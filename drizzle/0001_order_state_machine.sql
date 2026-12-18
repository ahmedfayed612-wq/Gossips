-- NEEDS HUMAN REVIEW: order state rules.
-- The order state machine lives in the database so it holds even if the UI has a bug.
--
--   payment_pending -> placed | payment_failed | cancelled
--   payment_failed  -> payment_pending (retry) | cancelled
--   placed          -> accepted | cancelled
--   accepted        -> preparing | cancelled
--   preparing       -> ready | cancelled
--   ready           -> served (dine_in) | picked_up (pickup) | out_for_delivery (delivery)
--   out_for_delivery-> delivered
--   any status whose payment_status is paid / partially_refunded -> refunded
--
-- Actor and device for order_events come from transaction-local settings:
--   select set_config('gossips.actor', '<who>', true), set_config('gossips.device', '<device>', true);

CREATE OR REPLACE FUNCTION gossips_order_transition_allowed(
  from_s order_status, to_s order_status, ch order_channel, pay payment_status
) RETURNS boolean
LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE
    WHEN to_s = 'refunded' THEN from_s <> 'refunded' AND pay IN ('paid', 'partially_refunded')
    WHEN from_s = 'payment_pending' THEN to_s IN ('placed', 'payment_failed', 'cancelled')
    WHEN from_s = 'payment_failed' THEN to_s IN ('payment_pending', 'cancelled')
    WHEN from_s = 'placed' THEN to_s IN ('accepted', 'cancelled')
    WHEN from_s = 'accepted' THEN to_s IN ('preparing', 'cancelled')
    WHEN from_s = 'preparing' THEN to_s IN ('ready', 'cancelled')
    WHEN from_s = 'ready' THEN
      (ch = 'dine_in' AND to_s = 'served')
      OR (ch = 'pickup' AND to_s = 'picked_up')
      OR (ch = 'delivery' AND to_s = 'out_for_delivery')
    WHEN from_s = 'out_for_delivery' THEN ch = 'delivery' AND to_s = 'delivered'
    ELSE false
  END
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION gossips_orders_guard() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.payment_method = 'card' AND NEW.status <> 'payment_pending' THEN
      RAISE EXCEPTION 'card orders must start as payment_pending' USING ERRCODE = 'check_violation';
    END IF;
    IF NEW.payment_method = 'cash' AND NEW.status <> 'placed' THEN
      RAISE EXCEPTION 'cash orders must start as placed' USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
  END IF;

  -- Identity and money are immutable once the order exists.
  IF NEW.id <> OLD.id OR NEW.public_token <> OLD.public_token OR NEW.channel <> OLD.channel
     OR NEW.idempotency_key <> OLD.idempotency_key OR NEW.branch_id <> OLD.branch_id
     OR NEW.total_piasters <> OLD.total_piasters OR NEW.subtotal_piasters <> OLD.subtotal_piasters
     OR NEW.discount_piasters <> OLD.discount_piasters THEN
    RAISE EXCEPTION 'order identity and totals are immutable' USING ERRCODE = 'check_violation';
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status
     AND NOT gossips_order_transition_allowed(OLD.status, NEW.status, OLD.channel, NEW.payment_status) THEN
    RAISE EXCEPTION 'illegal order transition % -> % (channel %)', OLD.status, NEW.status, OLD.channel
      USING ERRCODE = 'check_violation';
  END IF;

  NEW.updated_at := now();
  RETURN NEW;
END
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION gossips_orders_log_event() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  v_actor text := coalesce(nullif(current_setting('gossips.actor', true), ''), 'system');
  v_device text := coalesce(current_setting('gossips.device', true), '');
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO order_events (order_id, from_status, to_status, actor, device)
      VALUES (NEW.id, NULL, NEW.status, v_actor, v_device);
  ELSIF NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO order_events (order_id, from_status, to_status, actor, device)
      VALUES (NEW.id, OLD.status, NEW.status, v_actor, v_device);
  END IF;
  RETURN NULL;
END
$$;
--> statement-breakpoint
CREATE TRIGGER orders_guard
  BEFORE INSERT OR UPDATE ON orders
  FOR EACH ROW EXECUTE FUNCTION gossips_orders_guard();
--> statement-breakpoint
CREATE TRIGGER orders_log_event
  AFTER INSERT OR UPDATE ON orders
  FOR EACH ROW EXECUTE FUNCTION gossips_orders_log_event();
--> statement-breakpoint
CREATE OR REPLACE FUNCTION gossips_touch_updated_at() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END
$$;
--> statement-breakpoint
DO $$
DECLARE t text;
BEGIN
  FOR t IN
    SELECT c.table_name FROM information_schema.columns c
    JOIN information_schema.tables tb ON tb.table_name = c.table_name AND tb.table_schema = c.table_schema
    WHERE c.table_schema = 'public' AND c.column_name = 'updated_at'
      AND tb.table_type = 'BASE TABLE' AND c.table_name <> 'orders'
  LOOP
    EXECUTE format('CREATE TRIGGER %I BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION gossips_touch_updated_at()',
                   t || '_touch_updated_at', t);
  END LOOP;
END
$$;
