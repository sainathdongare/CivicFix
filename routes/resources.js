const express = require('express');
const { CATEGORIES, PRIORITIES, STATUSES, CIVIC_RESOURCES } = require('../data/resources');

const router = express.Router();

// GET /api/resources — Returns metadata and all category civic resources
router.get('/', (_req, res) => {
  return res.json({
    categories: CATEGORIES,
    priorities: PRIORITIES,
    statuses: STATUSES,
    resources: CIVIC_RESOURCES,
  });
});

// GET /api/resources/:category — Returns civic helplines & SDG 11 tips for a specific category
router.get('/:category', (req, res) => {
  const category = decodeURIComponent(req.params.category || '').trim();
  const resource = CIVIC_RESOURCES[category];
  if (!resource) {
    return res.status(404).json({ error: 'No resources found for the selected category.' });
  }
  return res.json({ resource });
});

module.exports = router;

