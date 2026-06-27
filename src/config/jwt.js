module.exports = {
  jwt: {
    secret: process.env.JWT_SECRET || 'proempresa_jwt_secret_change_in_production',
    expiresIn: process.env.JWT_EXPIRES_IN || '15m',
  },
  refreshToken: {
    secret: process.env.REFRESH_TOKEN_SECRET || 'proempresa_refresh_secret_change_in_production',
    expiresIn: process.env.REFRESH_TOKEN_EXPIRES_IN || '7d',
    cookieName: 'refresh_token',
    cookieOptions: {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days in ms
    },
  },
  bcrypt: {
    rounds: parseInt(process.env.BCRYPT_ROUNDS) || 12,
  },
};
