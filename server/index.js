require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const { initDB } = require('./db');

const app = express();
const PORT = process.env.PORT || 3001;
const isDev = process.env.NODE_ENV !== 'production';

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

app.use(express.json());
app.use(cors({
  origin: isDev ? ['http://localhost:5173', 'http://127.0.0.1:5173'] : false,
  credentials: true,
}));

// Serve uploaded images
app.use('/uploads', express.static(uploadsDir));

// API routes
app.use('/api/auth',      require('./routes/auth'));
app.use('/api/users',     require('./routes/users'));
app.use('/api/images',    require('./routes/images'));
app.use('/api/sequences', require('./routes/sequences'));

// Production: serve built React app
if (!isDev) {
  const distPath = path.join(__dirname, '../client/dist');
  app.use(express.static(distPath));
  app.get('*', (req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

initDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server läuft auf Port ${PORT} (${isDev ? 'development' : 'production'})`);
    });
  })
  .catch(err => {
    console.error('Datenbankinitialisierung fehlgeschlagen:', err);
    process.exit(1);
  });
