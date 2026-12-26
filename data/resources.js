const CATEGORIES = [
  'Roads & Potholes',
  'Street Lighting',
  'Waste Management',
  'Water & Drainage',
  'Public Parks & Safety',
  'Air & Noise Pollution',
];

const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
const STATUSES = ['Pending', 'In Progress', 'Resolved'];

const CIVIC_RESOURCES = {
  'Roads & Potholes': {
    category: 'Roads & Potholes',
    sdgTarget: 'SDG 11.2 — Safe, affordable & accessible transport systems',
    summary:
      'Promptly reporting road damage prevents accidents, improves public transit reliability, and reduces vehicle fuel waste caused by congestion.',
    color: '#0f5132',
    helplines: [
      { label: 'Public Works Road Helpline', contact: '1800-11-2244 (Toll-Free)', hours: '24/7 Emergency' },
      { label: 'Traffic Safety Control Room', contact: '103 / 112', hours: '24/7' },
      { label: 'Municipal Engineering Desk', contact: 'roads@civicfix-city.gov', hours: 'Mon–Sat, 9 AM – 6 PM' },
    ],
    tips: [
      'Include the nearest landmark, cross-street, or metro gate number so repair crews locate the exact spot quickly.',
      'Mark hazardous potholes safely only if it does not endanger you, and warn oncoming cyclists or pedestrians.',
      'Report faded zebra crossings and missing signage together with road surface damage for bundled repairs.',
    ],
    sustainability: [
      'Using recycled cold-mix asphalt and plastic-modified bitumen lowers carbon emissions in road repairs.',
      'Smooth, well-maintained streets encourage cycling, walking, and bus ridership over private cars.',
    ],
  },
  'Street Lighting': {
    category: 'Street Lighting',
    sdgTarget: 'SDG 11.7 — Safe, inclusive & accessible public spaces',
    summary:
      'Functional LED streetlights reduce night-time accidents, deter crime, and make evening transit safe for women, students, and senior citizens.',
    color: '#d97706',
    helplines: [
      { label: 'Electrical Utility Outage Line', contact: '1912', hours: '24/7' },
      { label: 'Municipal Streetlight Cell', contact: '1800-11-3311', hours: '7 AM – 10 PM' },
      { label: 'Women & Night Safety Helpline', contact: '1091 / 112', hours: '24/7' },
    ],
    tips: [
      'Note the pole identification number painted at eye level (if visible) for rapid technician dispatch.',
      'Mention whether a single lamp is flickering or an entire street circuit is out (helps detect feeder faults).',
      'Avoid touching exposed wires or open junction boxes; mark them as Critical priority immediately.',
    ],
    sustainability: [
      'Replacing sodium lamps with smart LEDs cuts municipal electricity consumption by up to 60%.',
      'Dark-sky shielded fixtures minimize light pollution and protect urban bird and insect habitats.',
    ],
  },
  'Waste Management': {
    category: 'Waste Management',
    sdgTarget: 'SDG 11.6 — Reduce adverse per-capita environmental impact of cities',
    summary:
      'Responsible waste segregation and timely collection prevent landfill overflow, groundwater contamination, and vector-borne diseases.',
    color: '#15803d',
    helplines: [
      { label: 'Solid Waste Collection Desk', contact: '1800-11-4455', hours: '6 AM – 8 PM' },
      { label: 'Swachh Sanitation Portal', contact: 'waste@civicfix-city.gov', hours: 'Mon–Sun, 8 AM – 6 PM' },
      { label: 'Hazardous / E-Waste Pickup', contact: '1800-22-9090', hours: 'Mon–Fri, 9 AM – 5 PM' },
    ],
    tips: [
      'Segregate household waste into wet (compostable), dry (recyclable), and domestic hazardous bins.',
      'Never burn fallen leaves or plastic waste; request a municipal green-waste pickup instead.',
      'Note the recurring pickup time missed and whether bins are overflowing onto sidewalks or drains.',
    ],
    sustainability: [
      'Composting kitchen waste at home or community pits diverts nearly 50% of urban waste from landfills.',
      'Refusing single-use plastics and participating in neighborhood repair cafés shrinks city waste streams.',
    ],
  },
  'Water & Drainage': {
    category: 'Water & Drainage',
    sdgTarget: 'SDG 11.5 — Reduce disaster losses & water-related urban disruptions',
    summary:
      'Fixing leaks quickly saves thousands of litres of treated drinking water, while clear storm drains prevent seasonal urban flooding.',
    color: '#0369a1',
    helplines: [
      { label: 'Water Supply & Leak Control', contact: '1916', hours: '24/7 Emergency' },
      { label: 'Stormwater Drain Hotline', contact: '1800-11-7788', hours: '24/7 During Monsoon' },
      { label: 'Water Quality Testing Lab', contact: 'waterlab@civicfix-city.gov', hours: 'Mon–Sat, 9 AM – 5 PM' },
    ],
    tips: [
      'Shut off your property valve if a leak originates after your meter; report main-line bursts as Critical.',
      'Clear plastic wrappers and leaves from roadside drain grates near your building before heavy rain.',
      'Document unusual water odor or discoloration before calling the water quality desk.',
    ],
    sustainability: [
      'Rainwater harvesting pits recharge local groundwater tables and ease peak pressure on city drains.',
      'Low-flow aerators and greywater reuse in gardens reduce household potable water demand by 25–35%.',
    ],
  },
  'Public Parks & Safety': {
    category: 'Public Parks & Safety',
    sdgTarget: 'SDG 11.7 — Universal access to green & safe public spaces',
    summary:
      'Well-kept parks cool urban heat islands, support mental well-being, and build stronger, safer neighborhood communities.',
    color: '#0d9488',
    helplines: [
      { label: 'Parks & Horticulture Dept.', contact: '1800-11-5522', hours: '8 AM – 6 PM' },
      { label: 'Emergency Services (Police/Med)', contact: '112', hours: '24/7' },
      { label: 'Community Welfare Desk', contact: 'parks@civicfix-city.gov', hours: 'Mon–Sat, 9 AM – 5 PM' },
    ],
    tips: [
      'Report broken playground fasteners, slippery walkways, or leaning tree branches right away.',
      'Mention the specific park entrance, walking track, or zone number so maintenance teams act accurately.',
      'Coordinate with local Resident Welfare Associations (RWAs) for weekend clean-up or plantation drives.',
    ],
    sustainability: [
      'Native shade trees require less irrigation, boost biodiversity, and can cool streets by 2–4°C.',
      'Permeable park pathways absorb stormwater naturally instead of overloading city sewers.',
    ],
  },
  'Air & Noise Pollution': {
    category: 'Air & Noise Pollution',
    sdgTarget: 'SDG 11.6 — Pay special attention to air quality & municipal noise',
    summary:
      'Curbing construction dust, open burning, and excessive noise protects respiratory health, sleep quality, and vulnerable residents.',
    color: '#7c3aed',
    helplines: [
      { label: 'Pollution Control Board Desk', contact: '1800-11-6699', hours: 'Mon–Sat, 8 AM – 8 PM' },
      { label: 'Noise Complaint Helpline', contact: '100 / 112', hours: '24/7 (Strict after 10 PM)' },
      { label: 'Clean Air Monitoring Cell', contact: 'cleanair@civicfix-city.gov', hours: 'Mon–Fri, 9 AM – 6 PM' },
    ],
    tips: [
      'Record the approximate time, source type (generator, open burning, dust), and recurring duration.',
      'Construction sites must use green shade nets and water sprinkling to control particulate dust (PM2.5/PM10).',
      'Check daily AQI advisories and wear an N95 mask outdoors when air quality dips below Moderate.',
    ],
    sustainability: [
      'Choosing public transit, carpooling, or e-bikes dramatically cuts urban tailpipe emissions.',
      'Preserving neighborhood green buffers helps absorb dust and dampen traffic noise levels.',
    ],
  },
};

module.exports = {
  CATEGORIES,
  PRIORITIES,
  STATUSES,
  CIVIC_RESOURCES,
};

