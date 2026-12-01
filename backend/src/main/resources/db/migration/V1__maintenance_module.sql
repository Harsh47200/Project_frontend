-- ============================================================================
-- Mamta Engineering Works - Maintenance Module Complete Schema & Seed SQL
-- Paste and run this entire script in Neon Console -> SQL Editor
-- Safe to re-run (uses IF NOT EXISTS and ON CONFLICT DO NOTHING)
-- ============================================================================

CREATE TABLE IF NOT EXISTS brands (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS machine_models (
    id BIGSERIAL PRIMARY KEY,
    brand_id BIGINT NOT NULL REFERENCES brands(id) ON DELETE CASCADE,
    model_name VARCHAR(120) NOT NULL,
    category VARCHAR(80) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT uq_brand_model UNIQUE (brand_id, model_name)
);

CREATE TABLE IF NOT EXISTS service_types (
    id BIGSERIAL PRIMARY KEY,
    brand_id BIGINT NOT NULL REFERENCES brands(id) ON DELETE CASCADE,
    name VARCHAR(150) NOT NULL,
    category VARCHAR(80) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT uq_brand_service UNIQUE (brand_id, name)
);

CREATE TABLE IF NOT EXISTS india_states (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    code VARCHAR(10)
);

CREATE TABLE IF NOT EXISTS india_districts (
    id BIGSERIAL PRIMARY KEY,
    state_id BIGINT NOT NULL REFERENCES india_states(id) ON DELETE CASCADE,
    name VARCHAR(120) NOT NULL,
    CONSTRAINT uq_state_district UNIQUE (state_id, name)
);

CREATE TABLE IF NOT EXISTS india_villages (
    id BIGSERIAL PRIMARY KEY,
    district_id BIGINT NOT NULL REFERENCES india_districts(id) ON DELETE CASCADE,
    name VARCHAR(150) NOT NULL,
    CONSTRAINT uq_district_village UNIQUE (district_id, name)
);

CREATE TABLE IF NOT EXISTS maintenance_requests (
    id BIGSERIAL PRIMARY KEY,
    request_no VARCHAR(30) NOT NULL UNIQUE,
    customer_name VARCHAR(120) NOT NULL,
    mobile VARCHAR(15) NOT NULL,
    email VARCHAR(160),
    brand_id BIGINT NOT NULL REFERENCES brands(id),
    model_id BIGINT NOT NULL REFERENCES machine_models(id),
    model_year INTEGER,
    serial_no VARCHAR(80),
    state VARCHAR(100) NOT NULL,
    district VARCHAR(120) NOT NULL,
    village VARCHAR(150) NOT NULL,
    description VARCHAR(500),
    preferred_date DATE,
    status VARCHAR(30) NOT NULL DEFAULT 'NEW',
    priority VARCHAR(20) NOT NULL DEFAULT 'NORMAL',
    assigned_to VARCHAR(120),
    admin_notes VARCHAR(1000),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS maintenance_request_services (
    request_id BIGINT NOT NULL REFERENCES maintenance_requests(id) ON DELETE CASCADE,
    service_type_id BIGINT NOT NULL REFERENCES service_types(id) ON DELETE CASCADE,
    PRIMARY KEY (request_id, service_type_id)
);

CREATE TABLE IF NOT EXISTS maintenance_request_images (
    id BIGSERIAL PRIMARY KEY,
    request_id BIGINT NOT NULL REFERENCES maintenance_requests(id) ON DELETE CASCADE,
    file_name VARCHAR(255) NOT NULL,
    content_type VARCHAR(100) NOT NULL,
    file_size BIGINT NOT NULL,
    image_data BYTEA NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS maintenance_status_history (
    id BIGSERIAL PRIMARY KEY,
    request_id BIGINT NOT NULL REFERENCES maintenance_requests(id) ON DELETE CASCADE,
    old_status VARCHAR(30),
    new_status VARCHAR(30) NOT NULL,
    changed_by VARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
    note VARCHAR(500),
    changed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS users (
    id BIGSERIAL PRIMARY KEY,
    username VARCHAR(80) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(120) NOT NULL,
    role VARCHAR(30) NOT NULL DEFAULT 'ADMIN',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Seed default admin user (change 'admin123' before running or update via Admin UI)
INSERT INTO users (username, password_hash, full_name, role, is_active, created_at, updated_at)
VALUES ('admin', encode(sha256('admin123'::bytea), 'hex'), 'Mamta Admin', 'ADMIN', TRUE, NOW(), NOW())
ON CONFLICT (username) DO NOTHING;

-- ============================================================================
-- 1. SEED BRANDS
-- ============================================================================
INSERT INTO brands (name, created_at) VALUES
('JCB', NOW()),
('Hitachi', NOW())
ON CONFLICT (name) DO NOTHING;

-- ============================================================================
-- 2. SEED MACHINE MODELS
-- ============================================================================
INSERT INTO machine_models (brand_id, model_name, category, is_active)
SELECT b.id, v.model_name, v.category, TRUE
FROM brands b
JOIN (VALUES
    ('JCB', '3DX', 'Backhoe Loader'),
    ('JCB', '3DX Plus', 'Backhoe Loader'),
    ('JCB', '3DX Super', 'Backhoe Loader'),
    ('JCB', '4DX', 'Backhoe Loader'),
    ('JCB', 'JS81', 'Mini Excavator'),
    ('JCB', 'JS140', 'Tracked Excavator'),
    ('JCB', 'JS205', 'Tracked Excavator'),
    ('Hitachi', 'ZX70', 'Midi Excavator'),
    ('Hitachi', 'ZX130', 'Tracked Excavator'),
    ('Hitachi', 'ZX200', 'Tracked Excavator'),
    ('Hitachi', 'ZX210LC', 'Tracked Excavator'),
    ('Hitachi', 'ZX350', 'Heavy Excavator'),
    ('Hitachi', 'EX200', 'Tracked Excavator')
) AS v(brand_name, model_name, category) ON b.name = v.brand_name
ON CONFLICT (brand_id, model_name) DO NOTHING;

-- ============================================================================
-- 3. SEED SERVICE TYPES
-- ============================================================================
INSERT INTO service_types (brand_id, name, category, is_active)
SELECT b.id, v.service_name, v.category, TRUE
FROM brands b
JOIN (VALUES
    ('JCB', 'KPC service', 'Hydraulic & Boom'),
    ('JCB', 'Bucket pin & bushing', 'Pins & Bushings'),
    ('JCB', 'Dipper pin & bushing', 'Pins & Bushings'),
    ('JCB', 'Rekdi pin & bushing', 'Pins & Bushings'),
    ('JCB', 'Loader arm pin & bushing', 'Pins & Bushings'),
    ('JCB', 'Kingpost & swing cylinder service', 'Hydraulic & Boom'),
    ('JCB', 'Hydraulic seal kit', 'Hydraulics'),
    ('JCB', 'Engine oil change', 'Fluids & Filters'),
    ('JCB', 'Hydraulic oil change', 'Fluids & Filters'),
    ('JCB', 'Filter replacement', 'Fluids & Filters'),
    ('JCB', 'Greasing', 'Preventive'),
    ('JCB', 'Gearbox/transmission service', 'Drivetrain'),
    ('JCB', 'Brake & axle service', 'Drivetrain'),
    ('JCB', 'Hose replacement', 'Hydraulics'),
    ('JCB', 'Undercarriage/tyre check', 'Undercarriage & Tyres'),
    ('JCB', 'Electrical/AC check', 'Electrical & AC'),
    ('JCB', 'Radiator & cooling system service', 'Engine & Cooling'),
    ('JCB', 'Fuel injector & pump service', 'Engine & Cooling'),
    ('JCB', 'General breakdown repair', 'Breakdown'),
    ('Hitachi', 'Track chain replacement / adjustment', 'Undercarriage'),
    ('Hitachi', 'Track roller & carrier roller service', 'Undercarriage'),
    ('Hitachi', 'Idler & recoil spring service', 'Undercarriage'),
    ('Hitachi', 'Sprocket replacement', 'Undercarriage'),
    ('Hitachi', 'Swing bearing & swing motor service', 'Swing & Slewing'),
    ('Hitachi', 'Boom/arm pin & bushing', 'Pins & Bushings'),
    ('Hitachi', 'Bucket teeth & adapter replacement', 'Attachments'),
    ('Hitachi', 'Hydraulic pump service & calibration', 'Hydraulics'),
    ('Hitachi', 'Main control valve (MCV) service', 'Hydraulics'),
    ('Hitachi', 'Final drive / travel motor service', 'Drivetrain'),
    ('Hitachi', 'Hydraulic seal kit', 'Hydraulics'),
    ('Hitachi', 'Engine oil & filter change', 'Fluids & Filters'),
    ('Hitachi', 'Hydraulic oil & filter change', 'Fluids & Filters'),
    ('Hitachi', 'Hose replacement', 'Hydraulics'),
    ('Hitachi', 'Greasing & preventive inspection', 'Preventive'),
    ('Hitachi', 'Electrical/ECU diagnostics & AC check', 'Electrical & AC'),
    ('Hitachi', 'Radiator & intercooler cleaning', 'Engine & Cooling'),
    ('Hitachi', 'General breakdown repair', 'Breakdown')
) AS v(brand_name, service_name, category) ON b.name = v.brand_name
ON CONFLICT (brand_id, name) DO NOTHING;

-- ============================================================================
-- 4. SEED INDIA STATES
-- ============================================================================
INSERT INTO india_states (name, code) VALUES
('Andhra Pradesh', 'AP'),
('Assam', 'AS'),
('Bihar', 'BR'),
('Chhattisgarh', 'CG'),
('Delhi', 'DL'),
('Goa', 'GA'),
('Gujarat', 'GJ'),
('Haryana', 'HR'),
('Himachal Pradesh', 'HP'),
('Jharkhand', 'JH'),
('Karnataka', 'KA'),
('Kerala', 'KL'),
('Madhya Pradesh', 'MP'),
('Maharashtra', 'MH'),
('Odisha', 'OD'),
('Punjab', 'PB'),
('Rajasthan', 'RJ'),
('Tamil Nadu', 'TN'),
('Telangana', 'TS'),
('Uttar Pradesh', 'UP'),
('Uttarakhand', 'UK'),
('West Bengal', 'WB')
ON CONFLICT (name) DO NOTHING;

-- ============================================================================
-- 5. SEED INDIA DISTRICTS
-- ============================================================================
INSERT INTO india_districts (state_id, name)
SELECT s.id, v.district_name
FROM india_states s
JOIN (VALUES
    ('Gujarat', 'Mehsana'), ('Gujarat', 'Ahmedabad'), ('Gujarat', 'Patan'),
    ('Gujarat', 'Banaskantha'), ('Gujarat', 'Sabarkantha'), ('Gujarat', 'Gandhinagar'),
    ('Gujarat', 'Surat'), ('Gujarat', 'Vadodara'), ('Gujarat', 'Rajkot'),
    ('Gujarat', 'Kutch'), ('Gujarat', 'Jamnagar'), ('Gujarat', 'Bhavnagar'),
    ('Gujarat', 'Anand'), ('Gujarat', 'Kheda'), ('Gujarat', 'Bharuch'),
    ('Gujarat', 'Junagadh'), ('Gujarat', 'Morbi'),
    ('Maharashtra', 'Mumbai'), ('Maharashtra', 'Pune'), ('Maharashtra', 'Nagpur'),
    ('Maharashtra', 'Nashik'), ('Maharashtra', 'Thane'), ('Maharashtra', 'Kolhapur'),
    ('Maharashtra', 'Aurangabad'), ('Maharashtra', 'Solapur'), ('Maharashtra', 'Satara'),
    ('Maharashtra', 'Sangli'), ('Maharashtra', 'Raigad'), ('Maharashtra', 'Ratnagiri'),
    ('Maharashtra', 'Sindhudurg'),
    ('Rajasthan', 'Jaipur'), ('Rajasthan', 'Udaipur'), ('Rajasthan', 'Jodhpur'),
    ('Rajasthan', 'Kota'), ('Rajasthan', 'Ajmer'), ('Rajasthan', 'Bikaner'),
    ('Rajasthan', 'Sirohi'), ('Rajasthan', 'Pali'), ('Rajasthan', 'Jalore'),
    ('Rajasthan', 'Barmer'), ('Rajasthan', 'Alwar'), ('Rajasthan', 'Bhilwara'),
    ('Karnataka', 'Bengaluru Urban'), ('Karnataka', 'Mysuru'), ('Karnataka', 'Hubballi-Dharwad'),
    ('Karnataka', 'Mangaluru'), ('Karnataka', 'Belagavi'), ('Karnataka', 'Kalaburagi'),
    ('Karnataka', 'Shivamogga'), ('Karnataka', 'Tumakuru'), ('Karnataka', 'Udupi'),
    ('Karnataka', 'Uttara Kannada'),
    ('Goa', 'North Goa'), ('Goa', 'South Goa'),
    ('Madhya Pradesh', 'Indore'), ('Madhya Pradesh', 'Bhopal'), ('Madhya Pradesh', 'Gwalior'),
    ('Madhya Pradesh', 'Jabalpur'), ('Madhya Pradesh', 'Ujjain'), ('Madhya Pradesh', 'Sagar'),
    ('Uttar Pradesh', 'Lucknow'), ('Uttar Pradesh', 'Kanpur Nagar'), ('Uttar Pradesh', 'Varanasi'),
    ('Uttar Pradesh', 'Agra'), ('Uttar Pradesh', 'Prayagraj'), ('Uttar Pradesh', 'Noida'),
    ('Haryana', 'Gurugram'), ('Haryana', 'Faridabad'), ('Haryana', 'Panipat'), ('Haryana', 'Karnal'),
    ('Punjab', 'Ludhiana'), ('Punjab', 'Amritsar'), ('Punjab', 'Jalandhar'), ('Punjab', 'Patiala'),
    ('Tamil Nadu', 'Chennai'), ('Tamil Nadu', 'Coimbatore'), ('Tamil Nadu', 'Madurai'),
    ('Telangana', 'Hyderabad'), ('Telangana', 'Warangal'), ('Telangana', 'Nizamabad'),
    ('Andhra Pradesh', 'Visakhapatnam'), ('Andhra Pradesh', 'Vijayawada'), ('Andhra Pradesh', 'Guntur'),
    ('Kerala', 'Thiruvananthapuram'), ('Kerala', 'Kochi'), ('Kerala', 'Kozhikode'),
    ('West Bengal', 'Kolkata'), ('West Bengal', 'Howrah'), ('West Bengal', 'Siliguri'),
    ('Bihar', 'Patna'), ('Bihar', 'Gaya'), ('Bihar', 'Muzaffarpur'),
    ('Odisha', 'Bhubaneswar'), ('Odisha', 'Cuttack'), ('Odisha', 'Rourkela'),
    ('Jharkhand', 'Ranchi'), ('Jharkhand', 'Jamshedpur'), ('Jharkhand', 'Dhanbad'),
    ('Chhattisgarh', 'Raipur'), ('Chhattisgarh', 'Bilaspur'), ('Chhattisgarh', 'Durg'),
    ('Assam', 'Kamrup'), ('Assam', 'Dibrugarh'),
    ('Uttarakhand', 'Dehradun'), ('Uttarakhand', 'Haridwar'),
    ('Himachal Pradesh', 'Shimla'), ('Himachal Pradesh', 'Kangra'),
    ('Delhi', 'New Delhi'), ('Delhi', 'South Delhi')
) AS v(state_name, district_name) ON s.name = v.state_name
ON CONFLICT (state_id, name) DO NOTHING;

-- ============================================================================
-- 6. SEED INDIA VILLAGES / TOWNS
-- ============================================================================
INSERT INTO india_villages (district_id, name)
SELECT d.id, v.village_name
FROM india_districts d
JOIN (VALUES
    ('Mehsana', 'Unjha'), ('Mehsana', 'Visnagar'), ('Mehsana', 'Vadnagar'),
    ('Mehsana', 'Kheralu'), ('Mehsana', 'Vijapur'), ('Mehsana', 'Kadi'),
    ('Mehsana', 'Becharaji'), ('Mehsana', 'Satlasana'), ('Mehsana', 'Jotana'),
    ('Mehsana', 'Mehsana City'),
    ('Patan', 'Siddhpur'), ('Patan', 'Patan City'), ('Patan', 'Chanasma'),
    ('Patan', 'Harij'), ('Patan', 'Radhanpur'), ('Patan', 'Sami'),
    ('Banaskantha', 'Palanpur'), ('Banaskantha', 'Deesa'), ('Banaskantha', 'Dhanera'),
    ('Banaskantha', 'Tharad'), ('Banaskantha', 'Danta'), ('Banaskantha', 'Vadgam'),
    ('Sabarkantha', 'Himmatnagar'), ('Sabarkantha', 'Idar'), ('Sabarkantha', 'Prantij'),
    ('Ahmedabad', 'Ahmedabad City'), ('Ahmedabad', 'Sanand'), ('Ahmedabad', 'Dholka'),
    ('Gandhinagar', 'Gandhinagar'), ('Gandhinagar', 'Kalol'), ('Gandhinagar', 'Mansa'),
    ('Pune', 'Pune City'), ('Pune', 'Pimpri-Chinchwad'), ('Pune', 'Baramati'), ('Pune', 'Chakan'),
    ('North Goa', 'Panaji'), ('North Goa', 'Mapusa'), ('North Goa', 'Ponda'),
    ('South Goa', 'Margao'), ('South Goa', 'Vasco da Gama')
) AS v(district_name, village_name) ON d.name = v.district_name
ON CONFLICT (district_id, name) DO NOTHING;
