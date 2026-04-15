const TEST_RESPONDER_LOCATION = {
  latitude: 12.93428,
  longitude: 79.13562
};

const TEST_RESPONDERS = [
  {
    name: 'Test Police',
    email: 'test.police@smart.local',
    phone: '5550001001',
    password: 'Police@123',
    role: 'police',
    location_lat: TEST_RESPONDER_LOCATION.latitude,
    location_lng: TEST_RESPONDER_LOCATION.longitude
  },
  {
    name: 'Test Ambulance',
    email: 'test.ambulance@smart.local',
    phone: '5550001002',
    password: 'Ambulance@123',
    role: 'ambulance',
    location_lat: TEST_RESPONDER_LOCATION.latitude,
    location_lng: TEST_RESPONDER_LOCATION.longitude
  }
];

const FIXED_LOCATION_TEST_EMAILS = new Set(
  TEST_RESPONDERS.map((user) => String(user.email || '').trim().toLowerCase())
);

function isFixedLocationTestResponder(email) {
  return FIXED_LOCATION_TEST_EMAILS.has(String(email || '').trim().toLowerCase());
}

function getTestResponderByEmail(email) {
  return TEST_RESPONDERS.find((user) => user.email === email) || null;
}

function getTestResponderByIdentifier(identifier) {
  const normalized = String(identifier || '').trim().toLowerCase();
  return TEST_RESPONDERS.find((user) => {
    return (
      user.email.toLowerCase() === normalized ||
      user.name.toLowerCase() === normalized ||
      String(user.phone || '').trim() === String(identifier || '').trim()
    );
  }) || null;
}

module.exports = {
  TEST_RESPONDERS,
  TEST_RESPONDER_LOCATION,
  isFixedLocationTestResponder,
  getTestResponderByEmail,
  getTestResponderByIdentifier
};
