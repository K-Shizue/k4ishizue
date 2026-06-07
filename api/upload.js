const { createClient } = require('@supabase/supabase-js');
const Busboy = require('busboy');
const { v4: uuidv4 } = require('uuid');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

const ALLOWED_EXTS = ['mp3', 'wav', 'ogg', 'flac'];
const MAX_BYTES = 50 * 1024 * 1024;

function slugify(text) {
  return text.toLowerCase().replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-');
}

// Vercel serverless tidak support express multer langsung
// Pakai busboy untuk parse multipart/form-data secara manual
function parseForm(req) {
  return new Promise((resolve, reject) => {
    const bb = Busboy({ headers: req.headers, limits: { fileSize: MAX_BYTES } });
    const fields = {};
    let fileBuffer = null;
    let fileName = '';
    let fileMime = '';
    let fileTooLarge = false;

    bb.on('field', (name, val) => { fields[name] = val; });

    bb.on('file', (name, stream, info) => {
      fileName = info.filename;
      fileMime = info.mimeType;
      const chunks = [];

      stream.on('data', chunk => chunks.push(chunk));
      stream.on('limit', () => { fileTooLarge = true; stream.resume(); });
      stream.on('end', () => {
        if (!fileTooLarge) fileBuffer = Buffer.concat(chunks);
      });
    });

    bb.on('finish', () => resolve({ fields, fileBuffer, fileName, fileMime, fileTooLarge }));
    bb.on('error', reject);
    req.pipe(bb);
  });
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ success: false, message: 'Method not allowed' });

  try {
    const { fields, fileBuffer, fileName, fileMime, fileTooLarge } = await parseForm(req);

    if (fileTooLarge) return res.status(400).json({ success: false, message: 'Ukuran file melebihi batas 50MB' });
    if (!fileBuffer) return res.status(400).json({ success: false, message: 'File audio tidak ditemukan' });

    const ext = fileName.split('.').pop().toLowerCase();
    if (!ALLOWED_EXTS.includes(ext)) {
      return res.status(400).json({ success: false, message: `Format tidak didukung. Gunakan: ${ALLOWED_EXTS.join(', ')}` });
    }

    const { title, artist, genre = 'Lainnya' } = fields;
    if (!title || !artist) return res.status(400).json({ success: false, message: 'Judul dan artis wajib diisi' });

    const storageName = `${slugify(title)}-${uuidv4().split('-')[0]}.${ext}`;

    const { error: upErr } = await supabase.storage
      .from(process.env.SUPABASE_BUCKET)
      .upload(storageName, fileBuffer, { contentType: fileMime, upsert: false });

    if (upErr) throw new Error(`Gagal upload: ${upErr.message}`);

    // URL pendek via proxy Vercel: https://suaranada.vercel.app/audio/nama-lagu.mp3
    const appUrl = process.env.APP_URL || `https://${process.env.VERCEL_URL}`;
    const audioUrl = `${appUrl}/${storageName}`;

    const { data: song, error: dbErr } = await supabase
      .from('songs')
      .insert({ title: title.trim(), artist: artist.trim(), genre, audio_url: audioUrl, filename: storageName, plays: 0 })
      .select()
      .single();

    if (dbErr) {
      await supabase.storage.from(process.env.SUPABASE_BUCKET).remove([storageName]);
      throw new Error(`Gagal simpan DB: ${dbErr.message}`);
    }

    res.status(201).json({
      success: true,
      message: 'Lagu berhasil diupload!',
      data: song,
      boombox: { url: audioUrl, samp_command: `/boombox ${audioUrl}` }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
