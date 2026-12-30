-- Contact rate limiting stores the visitor IP next to the message.
ALTER TABLE shipsite_contact_messages ADD COLUMN ip TEXT;
