export type FieldErrors<TField extends string> = Partial<Record<TField, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateEmail(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return "Email is required.";
  if (trimmed.length > 255 || !EMAIL_PATTERN.test(trimmed)) return "Enter a valid email address.";
  return undefined;
}

export interface LoginValues {
  email: string;
  password: string;
}

export function validateLogin(values: LoginValues): FieldErrors<keyof LoginValues> {
  const errors: FieldErrors<keyof LoginValues> = {};
  const emailError = validateEmail(values.email);
  if (emailError) errors.email = emailError;
  if (!values.password) {
    errors.password = "Password is required.";
  } else if (values.password.length > 128) {
    errors.password = "Password must be at most 128 characters.";
  }
  return errors;
}

export interface TaskFormValues {
  title: string;
  description: string;
  dueDate: string;
}

export function validateTaskForm(values: TaskFormValues): FieldErrors<keyof TaskFormValues> {
  const errors: FieldErrors<keyof TaskFormValues> = {};
  const title = values.title.trim();
  if (!title) {
    errors.title = "Title is required.";
  } else if (title.length > 200) {
    errors.title = "Title must be at most 200 characters.";
  }
  if (values.description.length > 5000) {
    errors.description = "Description must be at most 5000 characters.";
  }
  if (values.dueDate && !/^\d{4}-\d{2}-\d{2}$/.test(values.dueDate)) {
    errors.dueDate = "Enter a valid due date.";
  }
  return errors;
}

export interface RegisterValues {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export function validateRegister(values: RegisterValues): FieldErrors<keyof RegisterValues> {
  const errors: FieldErrors<keyof RegisterValues> = {};
  const name = values.name.trim();
  if (!name) {
    errors.name = "Name is required.";
  } else if (name.length > 100) {
    errors.name = "Name must be at most 100 characters.";
  }

  const emailError = validateEmail(values.email);
  if (emailError) errors.email = emailError;

  if (!values.password) {
    errors.password = "Password is required.";
  } else if (values.password.length < 8) {
    errors.password = "Use at least 8 characters.";
  } else if (values.password.length > 128) {
    errors.password = "Password must be at most 128 characters.";
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = "Confirm your password.";
  } else if (values.confirmPassword !== values.password) {
    errors.confirmPassword = "Passwords do not match.";
  }
  return errors;
}
