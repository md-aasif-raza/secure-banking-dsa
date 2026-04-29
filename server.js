const express = require('express');
const { execSync } = require('child_process');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

const runBank = (args) => {
    try {
        const output = execSync(`bank ${args.map(a => `"${a}"`).join(' ')}`, { encoding: 'utf-8' });
        return JSON.parse(output.trim());
    } catch (e) {
        return { s: 0 };
    }
};

app.post('/api/reg', (req, res) => res.json(runBank(['reg', req.body.u, req.body.p, (req.body.nm||'').replace(/ /g, '_')])));
app.post('/api/log', (req, res) => res.json(runBank(['log', req.body.u, req.body.p])));
app.post('/api/dep', (req, res) => res.json(runBank(['dep', req.body.u, req.body.a])));
app.post('/api/wit', (req, res) => res.json(runBank(['wit', req.body.u, req.body.a])));
app.post('/api/tra', (req, res) => res.json(runBank(['tra', req.body.u, req.body.to, req.body.a])));
app.post('/api/upd', (req, res) => res.json(runBank(['upd', req.body.u, req.body.p, (req.body.nm||'').replace(/ /g, '_')])));
app.post('/api/his', (req, res) => res.json(runBank(['his', req.body.u])));

app.listen(3000, () => console.log('Server running on http://localhost:3000'));
