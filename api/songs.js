const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') return res.status(405).json({ success: false, message: 'Method not allowed' });

  try {
    const { genre, sort, limit = 50, offset = 0 } = req.query;

    let query = supabase
      .from('songs')
      .select('*')
      .order(sort === 'plays' ? 'plays' : 'created_at', { ascending: false })
      .range(Number(offset), Number(offset) + Number(limit) - 1);

    if (genre && genre !== 'Semua') query = query.ilike('genre', genre);

    const { data, error } = await query;
    if (error) throw error;

    res.status(200).json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
