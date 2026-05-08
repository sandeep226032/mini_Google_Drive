import * as authRepository from '../repository/auth.repository.js';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../lib/jwt.js';
import { AppError } from '../lib/appError.js';

export const signup = async (userData) => {
  const existingUser = await authRepository.findUserByEmail(userData.email);
  if (existingUser) {
    throw new AppError('Email already in use', 400);
  }

  const user = await authRepository.createUser(userData);
  
  const accessToken = generateAccessToken(user._id);
  const refreshToken = generateRefreshToken(user._id, user.tokenVersion);

  user.password = undefined; // Don't return password

  return { user, accessToken, refreshToken };
};

export const login = async (email, password) => {
  console.log("hello from logging");
  const user = await authRepository.findUserByEmail(email);
  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new AppError('Invalid email or password', 401);
  }

  const accessToken = generateAccessToken(user._id);
  const refreshToken = generateRefreshToken(user._id, user.tokenVersion);

  user.password = undefined;

  return { user, accessToken, refreshToken };
};

export const refreshAuthToken = async (token) => {
  let decoded;
  try {
    decoded = verifyRefreshToken(token);
  } catch (err) {
    throw new AppError('Invalid or expired refresh token', 401);
  }

  const user = await authRepository.findUserById(decoded.id);
  if (!user) {
    throw new AppError('User not found', 404);
  }

  // Very important: Check tokenVersion
  if (user.tokenVersion !== decoded.tokenVersion) {
    throw new AppError('Invalid refresh token. Please login again.', 401);
  }

  const accessToken = generateAccessToken(user._id);
  
  return { accessToken };
};

export const logout = async (userId) => {
  // Invalidating refresh token by incrementing token version
  console.log("hello");                                     
  await authRepository.updateUserTokenVersion(userId);
  return true;
};
