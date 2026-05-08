import * as authService from '../services/auth.service.js';
import { catchAsync } from '../lib/catchAsync.js';
import { signupSchema, loginSchema, refreshTokenSchema } from '../lib/validators.js';
import { AppError } from '../lib/appError.js';

export const signup = catchAsync(async (req, res, next) => {
  const { error, value } = signupSchema.validate(req.body);
  if (error) {
    return next(new AppError(error.details[0].message, 400));
  }

  const result = await authService.signup(value);

  res.status(201).json({
    success: true,
    message: 'User registered successfully',
    data: result
  });
});

export const login = catchAsync(async (req, res, next) => {
  const { error, value } = loginSchema.validate(req.body);
  if (error) {
    return next(new AppError(error.details[0].message, 400));
  }

  const result = await authService.login(value.email, value.password);

  res.status(200).json({
    success: true,
    message: 'Login successful',
    data: result
  });
});

export const refresh = catchAsync(async (req, res, next) => {
  const { error, value } = refreshTokenSchema.validate(req.body);
  if (error) {
    return next(new AppError(error.details[0].message, 400));
  }

  const result = await authService.refreshAuthToken(value.refreshToken);

  res.status(200).json({
    success: true,
    message: 'Token refreshed successfully',
    data: result
  });
});

export const logout = catchAsync(async (req, res, next) => {
  // We assume req.user is populated by our protect middleware
  await authService.logout(req.user._id);

  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
    data: {}
  });
});
