require('dotenv').config();
const bcrypt = require('bcryptjs');
const { db, initSchema } = require('../config/db');

function runSeed({ forceLog = true } = {}) {
  initSchema();

  const existingUsers = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
  const existingComplaints = db.prepare('SELECT COUNT(*) AS count FROM complaints').get().count;

  if (existingUsers > 0 && existingComplaints > 0) {
    if (forceLog) {
      console.log(
        `Database already populated (${existingUsers} users, ${existingComplaints} complaints). Skipping seed.`
      );
    }
    return { seeded: false, users: existingUsers, complaints: existingComplaints };
  }

  const citizenHash = bcrypt.hashSync('Citizen@123', 10);
  const adminHash = bcrypt.hashSync('Admin@123', 10);

  const insertUser = db.prepare(`
    INSERT OR IGNORE INTO users (name, email, password_hash, role, neighborhood)
    VALUES (?, ?, ?, ?, ?)
  `);

  insertUser.run('Aarav Sharma', 'citizen@civicfix.local', citizenHash, 'citizen', 'Ward 12 – Indiranagar');
  insertUser.run('Priya Nair', 'priya@civicfix.local', citizenHash, 'citizen', 'Ward 7 – Green Park');
  insertUser.run('Meera Kulkarni (Admin)', 'admin@civicfix.local', adminHash, 'admin', 'City Civic Cell');

  const aarav = db.prepare('SELECT id FROM users WHERE email = ?').get('citizen@civicfix.local');
  const priya = db.prepare('SELECT id FROM users WHERE email = ?').get('priya@civicfix.local');

  if (existingComplaints === 0) {
    const sampleComplaints = [
      {
        reference_code: 'CF-2026-0001',
        user_id: aarav.id,
        title: 'Deep pothole near Metro Station Gate 2',
        category: 'Roads & Potholes',
        location: '100 Feet Road, Metro Gate 2, Indiranagar',
        description:
          'A wide, water-filled pothole has formed on the left lane near the metro exit. Two-wheelers are swerving abruptly into traffic during peak hours.',
        priority: 'High',
        status: 'In Progress',
        admin_notes: 'PWD inspection completed; cold-mix asphalt patch crew scheduled for tomorrow morning.',
        daysAgo: 6,
      },
      {
        reference_code: 'CF-2026-0002',
        user_id: priya.id,
        title: 'Five streetlights out along Oakwood Avenue',
        category: 'Street Lighting',
        location: 'Oakwood Avenue, Poles #14–#18, Green Park',
        description:
          'An entire stretch of approximately 150 meters is completely dark after 6:30 PM, making the walk from the bus stop unsafe for commuters and students.',
        priority: 'High',
        status: 'Pending',
        admin_notes: 'Queued for electrical feeder inspection by Zone 2 lighting team.',
        daysAgo: 4,
      },
      {
        reference_code: 'CF-2026-0003',
        user_id: aarav.id,
        title: 'Uncollected garbage overflowing at Market Square bins',
        category: 'Waste Management',
        location: 'Market Square Corner, Near Vegetable Mandi',
        description:
          'Community dry and wet waste bins have not been cleared for 3 days. Waste is spilling onto the footpath and attracting stray animals.',
        priority: 'Critical',
        status: 'In Progress',
        admin_notes: 'Extra compactor truck dispatched; daily pickup reminder issued to ward contractor.',
        daysAgo: 3,
      },
      {
        reference_code: 'CF-2026-0004',
        user_id: priya.id,
        title: 'Main water pipeline leakage flooding 4th Cross Road',
        category: 'Water & Drainage',
        location: '4th Cross Road, Near Community Hall, Green Park',
        description:
          'Clean drinking water has been continuously leaking from an underground valve joint since yesterday morning, causing road flooding and wastage.',
        priority: 'Critical',
        status: 'Pending',
        admin_notes: '',
        daysAgo: 1,
      },
      {
        reference_code: 'CF-2026-0005',
        user_id: aarav.id,
        title: 'Broken benches and damaged solar lamp in Central Eco Park',
        category: 'Public Parks & Safety',
        location: 'Central Eco Park, East Walking Track',
        description:
          'Two wooden benches near the senior citizens zone have broken slats and one solar garden lamp post is tilted after last week’s storm.',
        priority: 'Low',
        status: 'Resolved',
        admin_notes: 'Benches replaced with recycled composite planks and solar fixture realigned.',
        daysAgo: 14,
      },
      {
        reference_code: 'CF-2026-0006',
        user_id: priya.id,
        title: 'Construction dust & late-night generator noise near School Lane',
        category: 'Air & Noise Pollution',
        location: 'Plot 28, School Lane, Behind Public Library',
        description:
          'Unscreened cement unloading is sending thick dust across nearby apartments, and a diesel generator runs past 11:30 PM violating quiet-hour rules.',
        priority: 'Medium',
        status: 'Pending',
        admin_notes: '',
        daysAgo: 2,
      },
      {
        reference_code: 'CF-2026-0007',
        user_id: aarav.id,
        title: 'Clogged storm drain causing waterlogging after rain',
        category: 'Water & Drainage',
        location: '8th Main Junction, Opposite Post Office',
        description:
          'Plastic debris and silt blocked the roadside storm grate, submerging the crosswalk in ankle-deep water during even light showers.',
        priority: 'High',
        status: 'Resolved',
        admin_notes: 'Desilting completed and debris screen grate cleaned. Added to pre-monsoon checklist.',
        daysAgo: 11,
      },
      {
        reference_code: 'CF-2026-0008',
        user_id: priya.id,
        title: 'Faded pedestrian zebra crossing at Civic Hospital junction',
        category: 'Roads & Potholes',
        location: 'Civic Hospital Main Gate Crossing',
        description:
          'Thermoplastic crossing stripes are completely worn off, making it difficult for patients and wheelchair users to cross safely.',
        priority: 'Medium',
        status: 'Resolved',
        admin_notes: 'High-visibility reflective zebra stripes repainted overnight.',
        daysAgo: 16,
      },
    ];

    const insertComplaint = db.prepare(`
      INSERT INTO complaints (
        reference_code, user_id, title, category, location, description,
        priority, status, admin_notes, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now', ?), datetime('now', ?))
    `);

    const insertHistory = db.prepare(`
      INSERT INTO complaint_history (complaint_id, status, note, updated_by, created_at)
      VALUES (?, ?, ?, ?, datetime('now', ?))
    `);

    for (const item of sampleComplaints) {
      const createdOffset = `-${item.daysAgo} days`;
      const updatedOffset = item.status === 'Pending' ? createdOffset : `-${Math.max(0, item.daysAgo - 2)} days`;

      const result = insertComplaint.run(
        item.reference_code,
        item.user_id,
        item.title,
        item.category,
        item.location,
        item.description,
        item.priority,
        item.status,
        item.admin_notes,
        createdOffset,
        updatedOffset
      );

      const complaintId = Number(result.lastInsertRowid);
      const reporterName = item.user_id === aarav.id ? 'Aarav Sharma' : 'Priya Nair';

      insertHistory.run(complaintId, 'Pending', 'Complaint submitted by citizen.', reporterName, createdOffset);

      if (item.status === 'In Progress') {
        insertHistory.run(
          complaintId,
          'In Progress',
          item.admin_notes || 'Assigned to municipal field team.',
          'Meera Kulkarni (Admin)',
          updatedOffset
        );
      } else if (item.status === 'Resolved') {
        insertHistory.run(
          complaintId,
          'In Progress',
          'Work order issued to respective civic department.',
          'Meera Kulkarni (Admin)',
          `-${Math.max(1, item.daysAgo - 3)} days`
        );
        insertHistory.run(
          complaintId,
          'Resolved',
          item.admin_notes || 'Issue resolved and verified on site.',
          'Meera Kulkarni (Admin)',
          updatedOffset
        );
      }
    }
  }

  const finalUsers = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
  const finalComplaints = db.prepare('SELECT COUNT(*) AS count FROM complaints').get().count;

  if (forceLog) {
    console.log(`Seed complete: ${finalUsers} users, ${finalComplaints} sample complaints ready.`);
  }

  return { seeded: true, users: finalUsers, complaints: finalComplaints };
}

if (require.main === module) {
  runSeed({ forceLog: true });
}

module.exports = { runSeed };

