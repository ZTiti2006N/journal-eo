import type { FieldValue, Timestamp } from 'firebase/firestore';

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput {
  displayName: string;
  email: string;
  password: string;
}

export interface RegisterFormInput extends RegisterInput {
  passwordConfirmation: string;
}

export interface ForgotPasswordInput {
  email: string;
}

export interface UserDocument {
  uid: string;
  displayName: string;
  email: string;
  currency: 'USD';
  initialCapital: number;
  createdAt: FieldValue | Timestamp;
  updatedAt: FieldValue | Timestamp;
}
