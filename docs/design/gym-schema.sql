--
-- PostgreSQL database dump
--




--
-- Name: btree_gist; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS btree_gist WITH SCHEMA public;


--
-- Name: EXTENSION btree_gist; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION btree_gist IS 'support for indexing common datatypes in GiST';


--
-- Name: pg_trgm; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA public;


--
-- Name: EXTENSION pg_trgm; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION pg_trgm IS 'text similarity measurement and index searching based on trigrams';


--
-- Name: unaccent; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS unaccent WITH SCHEMA public;


--
-- Name: EXTENSION unaccent; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION unaccent IS 'text search dictionary that removes accents';


--
-- Name: AppointmentStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."AppointmentStatus" AS ENUM (
    'PENDING',
    'CONFIRMED',
    'REJECTED',
    'CANCELLED',
    'COMPLETED',
    'NO_SHOW'
);


--
-- Name: AwaitingRole; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."AwaitingRole" AS ENUM (
    'MEMBER',
    'TRAINER'
);


--
-- Name: CheckInMethod; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."CheckInMethod" AS ENUM (
    'QR',
    'PHONE'
);


--
-- Name: CheckoutType; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."CheckoutType" AS ENUM (
    'SELF',
    'STAFF',
    'AUTO'
);


--
-- Name: ClassStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."ClassStatus" AS ENUM (
    'SCHEDULED',
    'CANCELLED'
);


--
-- Name: DurationUnit; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."DurationUnit" AS ENUM (
    'DAY',
    'MONTH'
);


--
-- Name: EnrollmentStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."EnrollmentStatus" AS ENUM (
    'REGISTERED',
    'CANCELLED'
);


--
-- Name: OrderStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."OrderStatus" AS ENUM (
    'PENDING',
    'PAID',
    'CANCELLED',
    'EXPIRED'
);


--
-- Name: PackageStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."PackageStatus" AS ENUM (
    'ACTIVE',
    'INACTIVE'
);


--
-- Name: PackageType; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."PackageType" AS ENUM (
    'GYM',
    'PT'
);


--
-- Name: PaymentMethod; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."PaymentMethod" AS ENUM (
    'VNPAY',
    'CASH'
);


--
-- Name: PaymentStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."PaymentStatus" AS ENUM (
    'PENDING',
    'SUCCESS',
    'FAILED'
);


--
-- Name: ProposalKind; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."ProposalKind" AS ENUM (
    'INITIAL',
    'COUNTER',
    'RESCHEDULE',
    'CANCEL'
);


--
-- Name: ProposalStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."ProposalStatus" AS ENUM (
    'OPEN',
    'ACCEPTED',
    'REJECTED',
    'SUPERSEDED'
);


--
-- Name: Role; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."Role" AS ENUM (
    'ADMIN',
    'STAFF',
    'TRAINER',
    'MEMBER'
);


--
-- Name: SubscriptionStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."SubscriptionStatus" AS ENUM (
    'ACTIVE',
    'FROZEN',
    'EXPIRED',
    'CANCELLED'
);


--
-- Name: TrainerStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."TrainerStatus" AS ENUM (
    'ACTIVE',
    'INACTIVE'
);


--
-- Name: UserStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."UserStatus" AS ENUM (
    'ACTIVE',
    'LOCKED'
);


--
-- Name: audit_logs_block_change(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.audit_logs_block_change() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  RAISE EXCEPTION 'audit_logs chỉ được INSERT';
END $$;


--
-- Name: immutable_unaccent(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.immutable_unaccent(text) RETURNS text
    LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE
    AS $_$ SELECT public.unaccent('public.unaccent'::regdictionary, $1) $_$;




--
-- Name: appointment_proposals; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.appointment_proposals (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    appointment_id uuid NOT NULL,
    kind public."ProposalKind" NOT NULL,
    proposed_by_user_id uuid NOT NULL,
    proposed_role public."Role" NOT NULL,
    starts_at timestamp(6) with time zone,
    ends_at timestamp(6) with time zone,
    note text,
    status public."ProposalStatus" DEFAULT 'OPEN'::public."ProposalStatus" NOT NULL,
    reject_reason text,
    created_at timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT appointment_proposals_valid_range CHECK ((((kind = 'CANCEL'::public."ProposalKind") AND (starts_at IS NULL) AND (ends_at IS NULL)) OR ((kind <> 'CANCEL'::public."ProposalKind") AND (ends_at > starts_at))))
);


--
-- Name: appointments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.appointments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    subscription_id uuid NOT NULL,
    member_id uuid NOT NULL,
    trainer_id uuid NOT NULL,
    status public."AppointmentStatus" DEFAULT 'PENDING'::public."AppointmentStatus" NOT NULL,
    awaiting_role public."AwaitingRole",
    version integer DEFAULT 0 NOT NULL,
    starts_at timestamp(6) with time zone NOT NULL,
    ends_at timestamp(6) with time zone NOT NULL,
    completed_by_user_id uuid,
    completed_at timestamp(6) with time zone,
    note text,
    CONSTRAINT appointments_valid_range CHECK ((ends_at > starts_at))
);


--
-- Name: audit_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.audit_logs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    actor_user_id uuid NOT NULL,
    action text NOT NULL,
    target_type text NOT NULL,
    target_id uuid NOT NULL,
    data_before jsonb,
    data_after jsonb,
    reason text,
    created_at timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: check_ins; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.check_ins (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    member_id uuid NOT NULL,
    subscription_id uuid NOT NULL,
    method public."CheckInMethod" NOT NULL,
    checked_in_at timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    checked_out_at timestamp(6) with time zone,
    checkout_type public."CheckoutType",
    checked_in_by_user_id uuid NOT NULL
);


--
-- Name: class_enrollments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.class_enrollments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    class_id uuid NOT NULL,
    member_id uuid NOT NULL,
    status public."EnrollmentStatus" DEFAULT 'REGISTERED'::public."EnrollmentStatus" NOT NULL,
    created_at timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    cancelled_at timestamp(6) with time zone
);


--
-- Name: classes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.classes (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    description text,
    trainer_id uuid NOT NULL,
    capacity integer NOT NULL,
    starts_at timestamp(6) with time zone NOT NULL,
    ends_at timestamp(6) with time zone NOT NULL,
    cancel_before_minutes integer DEFAULT 120 NOT NULL,
    status public."ClassStatus" DEFAULT 'SCHEDULED'::public."ClassStatus" NOT NULL,
    CONSTRAINT classes_cancel_before_nonneg CHECK ((cancel_before_minutes >= 0)),
    CONSTRAINT classes_capacity_pos CHECK ((capacity > 0)),
    CONSTRAINT classes_valid_range CHECK ((ends_at > starts_at))
);


--
-- Name: members; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.members (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    member_code text NOT NULL,
    qr_token text NOT NULL
);


--
-- Name: notifications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.notifications (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    type text NOT NULL,
    title text NOT NULL,
    body text NOT NULL,
    target_type text,
    target_id uuid,
    is_read boolean DEFAULT false NOT NULL,
    dedup_key text,
    created_at timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: orders; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.orders (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    member_id uuid NOT NULL,
    package_id uuid NOT NULL,
    renewal_of_subscription_id uuid,
    price_snapshot integer NOT NULL,
    duration_value_snapshot integer NOT NULL,
    duration_unit_snapshot public."DurationUnit" NOT NULL,
    total_sessions_snapshot integer,
    session_minutes_snapshot integer,
    includes_class_snapshot boolean NOT NULL,
    starts_on date NOT NULL,
    total integer NOT NULL,
    status public."OrderStatus" DEFAULT 'PENDING'::public."OrderStatus" NOT NULL,
    expires_at timestamp(6) with time zone NOT NULL,
    receipt_number text,
    paid_at timestamp(6) with time zone,
    created_by_user_id uuid NOT NULL,
    created_at timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT orders_total_nonneg CHECK (((total >= 0) AND (price_snapshot >= 0)))
);


--
-- Name: packages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.packages (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    description text,
    type public."PackageType" NOT NULL,
    price integer NOT NULL,
    duration_value integer NOT NULL,
    duration_unit public."DurationUnit" NOT NULL,
    total_sessions integer,
    session_minutes integer,
    includes_class boolean DEFAULT false NOT NULL,
    benefits text[] DEFAULT ARRAY[]::text[],
    status public."PackageStatus" DEFAULT 'ACTIVE'::public."PackageStatus" NOT NULL,
    CONSTRAINT packages_price_nonneg CHECK ((price >= 0)),
    CONSTRAINT packages_sessions_by_type CHECK ((((type = 'PT'::public."PackageType") AND (total_sessions > 0)) OR ((type = 'GYM'::public."PackageType") AND (total_sessions IS NULL))))
);


--
-- Name: password_reset_tokens; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.password_reset_tokens (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    token_hash text NOT NULL,
    expires_at timestamp(6) with time zone NOT NULL,
    used_at timestamp(6) with time zone
);


--
-- Name: payments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.payments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    order_id uuid NOT NULL,
    method public."PaymentMethod" NOT NULL,
    amount integer NOT NULL,
    status public."PaymentStatus" DEFAULT 'PENDING'::public."PaymentStatus" NOT NULL,
    merchant_reference text NOT NULL,
    gateway_transaction_id text,
    gateway_payload jsonb,
    confirmed_by_user_id uuid,
    paid_at timestamp(6) with time zone,
    created_at timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT payments_amount_nonneg CHECK ((amount >= 0))
);


--
-- Name: subscriptions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.subscriptions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    member_id uuid NOT NULL,
    package_id uuid NOT NULL,
    order_id uuid NOT NULL,
    package_name text NOT NULL,
    total_sessions integer,
    session_minutes integer,
    includes_class boolean NOT NULL,
    starts_on date NOT NULL,
    ends_on date NOT NULL,
    status public."SubscriptionStatus" DEFAULT 'ACTIVE'::public."SubscriptionStatus" NOT NULL,
    freeze_starts_on date,
    freeze_days integer,
    freeze_reason text,
    CONSTRAINT subscriptions_frozen_days_range CHECK (((freeze_days IS NULL) OR ((freeze_days >= 1) AND (freeze_days <= 30)))),
    CONSTRAINT subscriptions_valid_range CHECK ((ends_on >= starts_on))
);


--
-- Name: trainer_availabilities; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.trainer_availabilities (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    trainer_id uuid NOT NULL,
    starts_at timestamp(6) with time zone NOT NULL,
    ends_at timestamp(6) with time zone NOT NULL,
    CONSTRAINT trainer_availabilities_valid_range CHECK ((ends_at > starts_at))
);


--
-- Name: trainers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.trainers (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    specialties text[] DEFAULT ARRAY[]::text[],
    bio text,
    experience_years integer,
    status public."TrainerStatus" DEFAULT 'ACTIVE'::public."TrainerStatus" NOT NULL
);


--
-- Name: training_notes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.training_notes (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    member_id uuid NOT NULL,
    trainer_id uuid NOT NULL,
    training_plan_id uuid,
    content text NOT NULL,
    progress_percent integer,
    created_at timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT training_notes_progress_range CHECK (((progress_percent IS NULL) OR ((progress_percent >= 0) AND (progress_percent <= 100))))
);


--
-- Name: training_plans; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.training_plans (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    member_id uuid NOT NULL,
    trainer_id uuid NOT NULL,
    title text NOT NULL,
    exercises jsonb DEFAULT '[]'::jsonb NOT NULL,
    progress_percent integer DEFAULT 0 NOT NULL,
    updated_at timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT training_plans_progress_range CHECK (((progress_percent >= 0) AND (progress_percent <= 100)))
);


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    email text,
    phone text NOT NULL,
    password_hash text,
    full_name text NOT NULL,
    date_of_birth date,
    avatar_url text,
    role public."Role" NOT NULL,
    status public."UserStatus" DEFAULT 'ACTIVE'::public."UserStatus" NOT NULL,
    shift text,
    token_version integer DEFAULT 0 NOT NULL,
    failed_login_count integer DEFAULT 0 NOT NULL,
    locked_until timestamp(6) with time zone,
    created_at timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: appointment_proposals appointment_proposals_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.appointment_proposals
    ADD CONSTRAINT appointment_proposals_pkey PRIMARY KEY (id);


--
-- Name: appointments appointments_no_overlap_member; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.appointments
    ADD CONSTRAINT appointments_no_overlap_member EXCLUDE USING gist (member_id WITH =, tstzrange(starts_at, ends_at, '[)'::text) WITH &&) WHERE ((status = 'CONFIRMED'::public."AppointmentStatus"));


--
-- Name: appointments appointments_no_overlap_trainer; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.appointments
    ADD CONSTRAINT appointments_no_overlap_trainer EXCLUDE USING gist (trainer_id WITH =, tstzrange(starts_at, ends_at, '[)'::text) WITH &&) WHERE ((status = 'CONFIRMED'::public."AppointmentStatus"));


--
-- Name: appointments appointments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.appointments
    ADD CONSTRAINT appointments_pkey PRIMARY KEY (id);


--
-- Name: audit_logs audit_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_pkey PRIMARY KEY (id);


--
-- Name: check_ins check_ins_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.check_ins
    ADD CONSTRAINT check_ins_pkey PRIMARY KEY (id);


--
-- Name: class_enrollments class_enrollments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.class_enrollments
    ADD CONSTRAINT class_enrollments_pkey PRIMARY KEY (id);


--
-- Name: classes classes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.classes
    ADD CONSTRAINT classes_pkey PRIMARY KEY (id);


--
-- Name: members members_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.members
    ADD CONSTRAINT members_pkey PRIMARY KEY (id);


--
-- Name: notifications notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);


--
-- Name: orders orders_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_pkey PRIMARY KEY (id);


--
-- Name: packages packages_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.packages
    ADD CONSTRAINT packages_pkey PRIMARY KEY (id);


--
-- Name: password_reset_tokens password_reset_tokens_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.password_reset_tokens
    ADD CONSTRAINT password_reset_tokens_pkey PRIMARY KEY (id);


--
-- Name: payments payments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_pkey PRIMARY KEY (id);


--
-- Name: subscriptions subscriptions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscriptions
    ADD CONSTRAINT subscriptions_pkey PRIMARY KEY (id);


--
-- Name: trainer_availabilities trainer_availabilities_no_overlap; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.trainer_availabilities
    ADD CONSTRAINT trainer_availabilities_no_overlap EXCLUDE USING gist (trainer_id WITH =, tstzrange(starts_at, ends_at, '[)'::text) WITH &&);


--
-- Name: trainer_availabilities trainer_availabilities_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.trainer_availabilities
    ADD CONSTRAINT trainer_availabilities_pkey PRIMARY KEY (id);


--
-- Name: trainers trainers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.trainers
    ADD CONSTRAINT trainers_pkey PRIMARY KEY (id);


--
-- Name: training_notes training_notes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.training_notes
    ADD CONSTRAINT training_notes_pkey PRIMARY KEY (id);


--
-- Name: training_plans training_plans_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.training_plans
    ADD CONSTRAINT training_plans_pkey PRIMARY KEY (id);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: appointment_proposals_appointment_id_created_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX appointment_proposals_appointment_id_created_at_idx ON public.appointment_proposals USING btree (appointment_id, created_at);


--
-- Name: appointment_proposals_one_open; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX appointment_proposals_one_open ON public.appointment_proposals USING btree (appointment_id) WHERE (status = 'OPEN'::public."ProposalStatus");


--
-- Name: appointments_member_id_starts_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX appointments_member_id_starts_at_idx ON public.appointments USING btree (member_id, starts_at);


--
-- Name: appointments_subscription_id_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX appointments_subscription_id_status_idx ON public.appointments USING btree (subscription_id, status);


--
-- Name: appointments_trainer_id_starts_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX appointments_trainer_id_starts_at_idx ON public.appointments USING btree (trainer_id, starts_at);


--
-- Name: audit_logs_target_type_target_id_created_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX audit_logs_target_type_target_id_created_at_idx ON public.audit_logs USING btree (target_type, target_id, created_at);


--
-- Name: check_ins_member_id_checked_in_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX check_ins_member_id_checked_in_at_idx ON public.check_ins USING btree (member_id, checked_in_at);


--
-- Name: check_ins_one_open_per_member; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX check_ins_one_open_per_member ON public.check_ins USING btree (member_id) WHERE (checked_out_at IS NULL);


--
-- Name: class_enrollments_member_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX class_enrollments_member_id_idx ON public.class_enrollments USING btree (member_id);


--
-- Name: class_enrollments_one_registered; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX class_enrollments_one_registered ON public.class_enrollments USING btree (class_id, member_id) WHERE (status = 'REGISTERED'::public."EnrollmentStatus");


--
-- Name: classes_starts_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX classes_starts_at_idx ON public.classes USING btree (starts_at);


--
-- Name: classes_trainer_id_starts_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX classes_trainer_id_starts_at_idx ON public.classes USING btree (trainer_id, starts_at);


--
-- Name: members_member_code_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX members_member_code_key ON public.members USING btree (member_code);


--
-- Name: members_qr_token_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX members_qr_token_key ON public.members USING btree (qr_token);


--
-- Name: members_user_id_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX members_user_id_key ON public.members USING btree (user_id);


--
-- Name: notifications_dedup_key_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX notifications_dedup_key_key ON public.notifications USING btree (dedup_key);


--
-- Name: notifications_user_id_is_read_created_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX notifications_user_id_is_read_created_at_idx ON public.notifications USING btree (user_id, is_read, created_at);


--
-- Name: orders_member_id_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX orders_member_id_status_idx ON public.orders USING btree (member_id, status);


--
-- Name: orders_one_pending_per_member_package; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX orders_one_pending_per_member_package ON public.orders USING btree (member_id, package_id) WHERE (status = 'PENDING'::public."OrderStatus");


--
-- Name: orders_receipt_number_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX orders_receipt_number_key ON public.orders USING btree (receipt_number);


--
-- Name: orders_status_expires_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX orders_status_expires_at_idx ON public.orders USING btree (status, expires_at);


--
-- Name: orders_status_paid_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX orders_status_paid_at_idx ON public.orders USING btree (status, paid_at);


--
-- Name: password_reset_tokens_token_hash_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX password_reset_tokens_token_hash_key ON public.password_reset_tokens USING btree (token_hash);


--
-- Name: password_reset_tokens_user_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX password_reset_tokens_user_id_idx ON public.password_reset_tokens USING btree (user_id);


--
-- Name: payments_gateway_transaction_id_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX payments_gateway_transaction_id_key ON public.payments USING btree (gateway_transaction_id);


--
-- Name: payments_merchant_reference_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX payments_merchant_reference_key ON public.payments USING btree (merchant_reference);


--
-- Name: payments_one_pending_per_order; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX payments_one_pending_per_order ON public.payments USING btree (order_id) WHERE (status = 'PENDING'::public."PaymentStatus");


--
-- Name: payments_one_success_per_order; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX payments_one_success_per_order ON public.payments USING btree (order_id) WHERE (status = 'SUCCESS'::public."PaymentStatus");


--
-- Name: payments_order_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX payments_order_id_idx ON public.payments USING btree (order_id);


--
-- Name: payments_status_paid_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX payments_status_paid_at_idx ON public.payments USING btree (status, paid_at);


--
-- Name: subscriptions_member_id_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX subscriptions_member_id_status_idx ON public.subscriptions USING btree (member_id, status);


--
-- Name: subscriptions_order_id_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX subscriptions_order_id_key ON public.subscriptions USING btree (order_id);


--
-- Name: trainer_availabilities_trainer_id_starts_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX trainer_availabilities_trainer_id_starts_at_idx ON public.trainer_availabilities USING btree (trainer_id, starts_at);


--
-- Name: trainers_user_id_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX trainers_user_id_key ON public.trainers USING btree (user_id);


--
-- Name: training_notes_member_id_created_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX training_notes_member_id_created_at_idx ON public.training_notes USING btree (member_id, created_at);


--
-- Name: training_plans_member_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX training_plans_member_id_idx ON public.training_plans USING btree (member_id);


--
-- Name: users_email_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX users_email_key ON public.users USING btree (email);


--
-- Name: users_full_name_search_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX users_full_name_search_idx ON public.users USING gin (public.immutable_unaccent(lower(full_name)) public.gin_trgm_ops);


--
-- Name: users_phone_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX users_phone_key ON public.users USING btree (phone);


--
-- Name: audit_logs audit_logs_no_update_delete; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER audit_logs_no_update_delete BEFORE DELETE OR UPDATE ON public.audit_logs FOR EACH ROW EXECUTE FUNCTION public.audit_logs_block_change();


--
-- Name: appointment_proposals appointment_proposals_appointment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.appointment_proposals
    ADD CONSTRAINT appointment_proposals_appointment_id_fkey FOREIGN KEY (appointment_id) REFERENCES public.appointments(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: appointment_proposals appointment_proposals_proposed_by_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.appointment_proposals
    ADD CONSTRAINT appointment_proposals_proposed_by_user_id_fkey FOREIGN KEY (proposed_by_user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: appointments appointments_completed_by_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.appointments
    ADD CONSTRAINT appointments_completed_by_user_id_fkey FOREIGN KEY (completed_by_user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: appointments appointments_member_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.appointments
    ADD CONSTRAINT appointments_member_id_fkey FOREIGN KEY (member_id) REFERENCES public.members(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: appointments appointments_subscription_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.appointments
    ADD CONSTRAINT appointments_subscription_id_fkey FOREIGN KEY (subscription_id) REFERENCES public.subscriptions(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: appointments appointments_trainer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.appointments
    ADD CONSTRAINT appointments_trainer_id_fkey FOREIGN KEY (trainer_id) REFERENCES public.trainers(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: audit_logs audit_logs_actor_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_actor_user_id_fkey FOREIGN KEY (actor_user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: check_ins check_ins_checked_in_by_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.check_ins
    ADD CONSTRAINT check_ins_checked_in_by_user_id_fkey FOREIGN KEY (checked_in_by_user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: check_ins check_ins_member_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.check_ins
    ADD CONSTRAINT check_ins_member_id_fkey FOREIGN KEY (member_id) REFERENCES public.members(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: check_ins check_ins_subscription_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.check_ins
    ADD CONSTRAINT check_ins_subscription_id_fkey FOREIGN KEY (subscription_id) REFERENCES public.subscriptions(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: class_enrollments class_enrollments_class_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.class_enrollments
    ADD CONSTRAINT class_enrollments_class_id_fkey FOREIGN KEY (class_id) REFERENCES public.classes(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: class_enrollments class_enrollments_member_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.class_enrollments
    ADD CONSTRAINT class_enrollments_member_id_fkey FOREIGN KEY (member_id) REFERENCES public.members(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: classes classes_trainer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.classes
    ADD CONSTRAINT classes_trainer_id_fkey FOREIGN KEY (trainer_id) REFERENCES public.trainers(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: members members_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.members
    ADD CONSTRAINT members_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: notifications notifications_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: orders orders_created_by_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_created_by_user_id_fkey FOREIGN KEY (created_by_user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: orders orders_member_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_member_id_fkey FOREIGN KEY (member_id) REFERENCES public.members(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: orders orders_package_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_package_id_fkey FOREIGN KEY (package_id) REFERENCES public.packages(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: orders orders_renewal_of_subscription_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_renewal_of_subscription_id_fkey FOREIGN KEY (renewal_of_subscription_id) REFERENCES public.subscriptions(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: password_reset_tokens password_reset_tokens_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.password_reset_tokens
    ADD CONSTRAINT password_reset_tokens_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: payments payments_confirmed_by_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_confirmed_by_user_id_fkey FOREIGN KEY (confirmed_by_user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: payments payments_order_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_order_id_fkey FOREIGN KEY (order_id) REFERENCES public.orders(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: subscriptions subscriptions_member_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscriptions
    ADD CONSTRAINT subscriptions_member_id_fkey FOREIGN KEY (member_id) REFERENCES public.members(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: subscriptions subscriptions_order_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscriptions
    ADD CONSTRAINT subscriptions_order_id_fkey FOREIGN KEY (order_id) REFERENCES public.orders(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: subscriptions subscriptions_package_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscriptions
    ADD CONSTRAINT subscriptions_package_id_fkey FOREIGN KEY (package_id) REFERENCES public.packages(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: trainer_availabilities trainer_availabilities_trainer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.trainer_availabilities
    ADD CONSTRAINT trainer_availabilities_trainer_id_fkey FOREIGN KEY (trainer_id) REFERENCES public.trainers(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: trainers trainers_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.trainers
    ADD CONSTRAINT trainers_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: training_notes training_notes_member_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.training_notes
    ADD CONSTRAINT training_notes_member_id_fkey FOREIGN KEY (member_id) REFERENCES public.members(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: training_notes training_notes_trainer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.training_notes
    ADD CONSTRAINT training_notes_trainer_id_fkey FOREIGN KEY (trainer_id) REFERENCES public.trainers(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: training_notes training_notes_training_plan_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.training_notes
    ADD CONSTRAINT training_notes_training_plan_id_fkey FOREIGN KEY (training_plan_id) REFERENCES public.training_plans(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: training_plans training_plans_member_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.training_plans
    ADD CONSTRAINT training_plans_member_id_fkey FOREIGN KEY (member_id) REFERENCES public.members(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: training_plans training_plans_trainer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.training_plans
    ADD CONSTRAINT training_plans_trainer_id_fkey FOREIGN KEY (trainer_id) REFERENCES public.trainers(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- PostgreSQL database dump complete
--


