DO $$ 
DECLARE 
   new_user_id uuid;
BEGIN
   -- Check if user exists
   IF NOT EXISTS (SELECT 1 FROM app_users WHERE email = 'admin@bencler.com') THEN
       -- Insert user (Password: admin)
       INSERT INTO app_users (email, password_hash, full_name) 
       VALUES ('admin@bencler.com', '$2a$12$w3O1WJ8eR.v/Q6yG2VzH7O1796lR6oXVyYh3Y2a6G9W5zL2rA9b/2', 'Store Admin')
       RETURNING id INTO new_user_id;
       
       -- Assign admin role
       INSERT INTO user_roles (user_id, role) VALUES (new_user_id, 'admin');
   END IF;
END $$;
