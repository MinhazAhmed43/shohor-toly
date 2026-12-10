export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+]?[0-9\s-]{7,20}$/;

export function validatePasswordStrength(password) {
  if (typeof password !== 'string' || password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (!/[A-Z]/.test(password)) {
    return 'Password must contain at least one uppercase letter.';
  }
  if (!/[a-z]/.test(password)) {
    return 'Password must contain at least one lowercase letter.';
  }
  if (!/[0-9]/.test(password)) {
    return 'Password must contain at least one number.';
  }
  return null;
}

export function validateRegistrationInput(body) {
  const errors = [];
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const phone = typeof body.phone === 'string' && body.phone.trim() ? body.phone.trim() : null;
  const password = body.password || '';
  const confirmPassword = body.confirmPassword || '';
  const acceptedTerms = Boolean(body.acceptedTerms);

  if (!name || name.length < 2 || name.length > 80) {
    errors.push('Full name must be between 2 and 80 characters.');
  }

  if (!email || !EMAIL_REGEX.test(email)) {
    errors.push('Please provide a valid email address.');
  }

  if (phone && !PHONE_REGEX.test(phone)) {
    errors.push('Please provide a valid phone number.');
  }

  const pwdError = validatePasswordStrength(password);
  if (pwdError) {
    errors.push(pwdError);
  }

  if (password !== confirmPassword) {
    errors.push('Password and Confirm Password do not match.');
  }

  if (!acceptedTerms) {
    errors.push('You must accept the Terms and Conditions to register.');
  }

  return {
    isValid: errors.length === 0,
    errors,
    sanitized: { name, email, phone, password }
  };
}

export function validateProfileUpdateInput(body) {
  const errors = [];
  const updates = {};

  if (body.name !== undefined) {
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (name.length < 2 || name.length > 80) {
      errors.push('Full name must be between 2 and 80 characters.');
    } else {
      updates.name = name;
    }
  }

  if (body.phone !== undefined) {
    if (body.phone === null || body.phone === '') {
      updates.phone = null;
    } else if (typeof body.phone === 'string' && PHONE_REGEX.test(body.phone.trim())) {
      updates.phone = body.phone.trim();
    } else {
      errors.push('Please provide a valid phone number.');
    }
  }

  if (body.profileImage !== undefined) {
    if (body.profileImage === null || body.profileImage === '') {
      updates.profileImage = null;
    } else if (
      typeof body.profileImage === 'string' &&
      /^https?:\/\/.+/i.test(body.profileImage.trim())
    ) {
      updates.profileImage = body.profileImage.trim();
    } else {
      errors.push('Profile image must be a valid HTTP/HTTPS URL.');
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    updates
  };
}

export function validateMerchantApplicationInput(body) {
  const errors = [];
  const businessName = typeof body.businessName === 'string' ? body.businessName.trim() : '';
  const businessCategory =
    typeof body.businessCategory === 'string' ? body.businessCategory.trim() : '';
  const businessAddress =
    typeof body.businessAddress === 'string' ? body.businessAddress.trim() : '';
  const contactNumber =
    typeof body.contactNumber === 'string' ? body.contactNumber.trim() : '';
  const supportingInformation =
    typeof body.supportingInformation === 'string' ? body.supportingInformation.trim() : '';

  if (businessName.length < 2 || businessName.length > 120) {
    errors.push('Business name must be between 2 and 120 characters.');
  }
  if (!businessCategory) {
    errors.push('Business category is required.');
  }
  if (businessAddress.length < 5 || businessAddress.length > 250) {
    errors.push('Business address must be between 5 and 250 characters.');
  }
  if (!PHONE_REGEX.test(contactNumber)) {
    errors.push('Please provide a valid business contact number.');
  }
  if (supportingInformation.length > 1000) {
    errors.push('Supporting information cannot exceed 1000 characters.');
  }

  return {
    isValid: errors.length === 0,
    errors,
    sanitized: {
      businessName,
      businessCategory,
      businessAddress,
      contactNumber,
      supportingInformation
    }
  };
}