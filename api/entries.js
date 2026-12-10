const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

module.exports = async (req, res) => {
  if (req.method === 'POST') {
    const { message } = req.body || {};
    if (!message || message.length > 500) {
      return res.status(400).json({ error: 'Invalid message' });
    }
    const { error } = await supabase.from('entries').insert({ message });
    if (error) {
      console.error('POST error:', error);
      return res.status(500).json({ error: 'Could not save' });
    }
    return res.status(201).json({ ok: true });
  }

  if (req.method === 'GET') {
    const { data, error } = await supabase
      .from('entries')
      .select('id, message, created_at')
      .order('created_at', { ascending: false })
      .limit(50);
    if (error) {
      console.error('GET error:', error);
      return res.status(500).json({ error: 'Could not load' });
    }
    return res.status(200).json(data);
  }

  res.status(405).json({ error: 'Method not allowed' });
};
