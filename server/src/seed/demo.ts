if (process.env.NODE_ENV === 'production') {
  throw new Error('Demo seed is blocked in production.');
}

export const DEMO_USER_EMAIL = 'demo@cashrunway.in';
