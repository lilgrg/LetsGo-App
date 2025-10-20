/**
 * Edge Cases Test Setup
 * Global setup for edge case testing
 */

// Mock external services
jest.mock('react-native-geolocation-service', () => ({
  getCurrentPosition: jest.fn(),
  watchPosition: jest.fn(),
  clearWatch: jest.fn(),
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
}));

jest.mock('react-native-permissions', () => ({
  request: jest.fn(),
  check: jest.fn(),
  PERMISSIONS: {
    ANDROID: {
      ACCESS_FINE_LOCATION: 'android.permission.ACCESS_FINE_LOCATION',
    },
    IOS: {
      LOCATION_WHEN_IN_USE: 'ios.permission.LOCATION_WHEN_IN_USE',
    },
  },
  RESULTS: {
    GRANTED: 'granted',
    DENIED: 'denied',
    BLOCKED: 'blocked',
  },
}));

// Global test utilities
global.testUtils = {
  createMockUser: (overrides = {}) => ({
    id: 'test-user-id',
    phone: '+15551234567',
    display_name: 'Test User',
    email: 'test@example.com',
    age: 25,
    gender: 'non-binary',
    location: { lat: 40.7128, lng: -74.0060 },
    location_name: 'New York, NY',
    is_verified: true,
    is_active: true,
    ...overrides,
  }),

  createMockHangout: (overrides = {}) => ({
    id: 'test-hangout-id',
    title: 'Test Hangout',
    description: 'A test hangout',
    start_time: new Date('2025-12-31T10:00:00'),
    end_time: new Date('2025-12-31T12:00:00'),
    location: { lat: 40.7128, lng: -74.0060 },
    location_name: 'Central Park, New York',
    max_attendees: 4,
    current_attendees: 1,
    category: 'social',
    status: 'active',
    ...overrides,
  }),

  createMockMessage: (overrides = {}) => ({
    id: 'test-message-id',
    sender_id: 'user1',
    recipient_id: 'user2',
    content: 'Hello, how are you?',
    message_type: 'text',
    is_read: false,
    created_at: new Date(),
    ...overrides,
  }),
};

// Global test constants
global.TEST_CONSTANTS = {
  VALID_PHONE: '+15551234567',
  INVALID_PHONE: '123',
  VALID_COORDINATES: { lat: 40.7128, lng: -74.0060 },
  INVALID_COORDINATES: { lat: 91, lng: 181 },
  VALID_TOKEN: 'valid-jwt-token',
  INVALID_TOKEN: 'invalid-token',
  VALID_USER_ID: 'test-user-id',
  INVALID_USER_ID: 'invalid-user-id',
};

// Global test helpers
global.testHelpers = {
  waitFor: (ms) => new Promise(resolve => setTimeout(resolve, ms)),
  
  mockNetworkError: () => {
    jest.spyOn(global, 'fetch').mockRejectedValue(new Error('Network error'));
  },
  
  mockNetworkSuccess: (data) => {
    jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(data),
    });
  },
  
  restoreNetwork: () => {
    jest.spyOn(global, 'fetch').mockRestore();
  },
  
  mockLocationPermission: (granted = true) => {
    const mockRequest = jest.fn().mockResolvedValue(
      granted ? 'granted' : 'denied'
    );
    jest.doMock('react-native-permissions', () => ({
      request: mockRequest,
      check: jest.fn().mockResolvedValue(granted ? 'granted' : 'denied'),
    }));
  },
  
  mockLocationServices: (enabled = true) => {
    jest.doMock('react-native-geolocation-service', () => ({
      getCurrentPosition: jest.fn().mockImplementation((success, error) => {
        if (enabled) {
          success({
            coords: {
              latitude: 40.7128,
              longitude: -74.0060,
              accuracy: 10,
            },
          });
        } else {
          error({ code: 1, message: 'Location services disabled' });
        }
      }),
    }));
  },
};

// Setup test environment
beforeAll(() => {
  // Set test environment variables
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'test-secret';
  process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test_db';
  
  // Mock console methods to reduce noise
  global.console = {
    ...console,
    log: jest.fn(),
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  };
});

// Cleanup after each test
afterEach(() => {
  jest.clearAllMocks();
  jest.restoreAllMocks();
});

// Cleanup after all tests
afterAll(() => {
  jest.resetAllMocks();
});
