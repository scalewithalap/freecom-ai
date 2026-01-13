
-- ============================================================================
-- SECTION 35: TEAM & ROLES (RBAC)
-- ============================================================================

CREATE TABLE IF NOT EXISTS admin_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  description TEXT,
  permissions JSONB NOT NULL DEFAULT '[]', -- Array of permission strings e.g. ["orders.view", "products.manage"]
  is_system BOOLEAN DEFAULT FALSE, -- Prevent deleting system roles like 'Super Admin'
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS team_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  clerk_id TEXT UNIQUE,
  email TEXT UNIQUE NOT NULL,
  first_name TEXT,
  last_name TEXT,
  role_id UUID REFERENCES admin_roles(id) ON DELETE SET NULL,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS
ALTER TABLE admin_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE team_members ENABLE ROW LEVEL SECURITY;

-- Service Role Policies (Admin Panel uses Service Role for management usually, or we can add authenticated policies)
CREATE POLICY "service_manage_admin_roles" ON admin_roles
  FOR ALL USING ((SELECT auth.role()) = 'service_role');

CREATE POLICY "service_manage_team_members" ON team_members
  FOR ALL USING ((SELECT auth.role()) = 'service_role');

-- Seed Default Roles
INSERT INTO admin_roles (name, description, permissions, is_system) VALUES
('Super Admin', 'Full access to all features', '["*"]'::jsonb, TRUE),
('Editor', 'Can manage content and products', '["products.manage", "blog.manage", "files.manage"]'::jsonb, TRUE),
('Support', 'Can view orders and chat', '["orders.view", "customers.view", "chat.manage"]'::jsonb, TRUE),
('Analyst', 'Can view analytics only', '["analytics.view"]'::jsonb, TRUE)
ON CONFLICT (name) DO NOTHING;

-- Trigger
DROP TRIGGER IF EXISTS update_admin_roles_updated_at ON admin_roles;
CREATE TRIGGER update_admin_roles_updated_at BEFORE UPDATE ON admin_roles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_team_members_updated_at ON team_members;
CREATE TRIGGER update_team_members_updated_at BEFORE UPDATE ON team_members
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
