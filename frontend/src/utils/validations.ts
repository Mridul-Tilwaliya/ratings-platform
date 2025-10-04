// frontend/src/utils/validations.ts

export interface ValidationResult {
  isValid: boolean;
  message?: string;
}

// Name validation: 20-60 characters
export const validateName = (name: string): ValidationResult => {
  if (!name || name.trim().length === 0) {
    return { isValid: false, message: 'Name is required' };
  }
  
  if (name.length < 20) {
    return { isValid: false, message: 'Name must be at least 20 characters long' };
  }
  
  if (name.length > 60) {
    return { isValid: false, message: 'Name cannot exceed 60 characters' };
  }
  
  return { isValid: true };
};

// Password validation: 8-16 chars, uppercase, special char
export const validatePassword = (password: string): ValidationResult => {
  if (!password || password.length === 0) {
    return { isValid: false, message: 'Password is required' };
  }
  
  if (password.length < 8 || password.length > 16) {
    return { isValid: false, message: 'Password must be 8-16 characters long' };
  }
  
  if (!/(?=.*[A-Z])/.test(password)) {
    return { isValid: false, message: 'Password must contain at least one uppercase letter' };
  }
  
  if (!/(?=.*[^a-zA-Z0-9])/.test(password)) {
    return { isValid: false, message: 'Password must contain at least one special character' };
  }
  
  return { isValid: true };
};

// Address validation: max 400 characters
export const validateAddress = (address: string): ValidationResult => {
  if (!address || address.trim().length === 0) {
    return { isValid: true }; // Address is optional
  }
  
  if (address.length > 400) {
    return { isValid: false, message: 'Address cannot exceed 400 characters' };
  }
  
  return { isValid: true };
};

// Email validation
export const validateEmail = (email: string): ValidationResult => {
  if (!email || email.trim().length === 0) {
    return { isValid: false, message: 'Email is required' };
  }
  
  const emailRegex = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;
  if (!emailRegex.test(email)) {
    return { isValid: false, message: 'Please enter a valid email address' };
  }
  
  return { isValid: true };
};

// Rating validation: 1-5
export const validateRating = (rating: number): ValidationResult => {
  if (rating < 1 || rating > 5) {
    return { isValid: false, message: 'Rating must be between 1 and 5' };
  }
  
  if (!Number.isInteger(rating)) {
    return { isValid: false, message: 'Rating must be a whole number' };
  }
  
  return { isValid: true };
};

// Comment validation: max 500 characters
export const validateComment = (comment: string): ValidationResult => {
  if (comment && comment.length > 500) {
    return { isValid: false, message: 'Comment cannot exceed 500 characters' };
  }
  
  return { isValid: true };
};

// Store name validation
export const validateStoreName = (name: string): ValidationResult => {
  if (!name || name.trim().length === 0) {
    return { isValid: false, message: 'Store name is required' };
  }
  
  if (name.length < 2) {
    return { isValid: false, message: 'Store name must be at least 2 characters long' };
  }
  
  if (name.length > 100) {
    return { isValid: false, message: 'Store name cannot exceed 100 characters' };
  }
  
  return { isValid: true };
};

// Comprehensive user registration validation
export const validateUserRegistration = (userData: {
  name: string;
  email: string;
  password: string;
  address: string;
}): ValidationResult => {
  const nameValidation = validateName(userData.name);
  if (!nameValidation.isValid) return nameValidation;
  
  const emailValidation = validateEmail(userData.email);
  if (!emailValidation.isValid) return emailValidation;
  
  const passwordValidation = validatePassword(userData.password);
  if (!passwordValidation.isValid) return passwordValidation;
  
  const addressValidation = validateAddress(userData.address);
  if (!addressValidation.isValid) return addressValidation;
  
  return { isValid: true };
};

// Password strength indicator
export const getPasswordStrength = (password: string): {
  strength: 'weak' | 'medium' | 'strong' | 'very-strong';
  score: number;
  feedback: string[];
} => {
  const feedback: string[] = [];
  let score = 0;

  // Length check
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;

  // Character variety checks
  if (/[A-Z]/.test(password)) score += 1;
  if (/[a-z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  // Feedback
  if (password.length < 8) feedback.push('At least 8 characters');
  if (!/[A-Z]/.test(password)) feedback.push('One uppercase letter');
  if (!/[^A-Za-z0-9]/.test(password)) feedback.push('One special character');

  let strength: 'weak' | 'medium' | 'strong' | 'very-strong';
  if (score <= 2) strength = 'weak';
  else if (score <= 4) strength = 'medium';
  else if (score <= 6) strength = 'strong';
  else strength = 'very-strong';

  return { strength, score, feedback };
};

// Real-time validation helper
export const debouncedValidation = (validator: (value: string) => ValidationResult, delay: number = 500) => {
  let timeoutId: NodeJS.Timeout;
  
  return (value: string): Promise<ValidationResult> => {
    return new Promise((resolve) => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        resolve(validator(value));
      }, delay);
    });
  };
};