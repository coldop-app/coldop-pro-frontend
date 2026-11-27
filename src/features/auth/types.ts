export type SignInInput = {
  phoneNumber: string
  password: string
}

export type AuthUser = {
  id: string
  name: string
  email: string
  emailVerified: boolean
  image: string | null
  phoneNumber: string
  phoneNumberVerified: boolean
  role: string
  banned: boolean
  banReason: string | null
  banExpires: string | null
  companyId: string | null
  createdAt: string
  updatedAt: string
}

export type SignInResult = {
  token: string
  user: AuthUser
}

export type RequestPasswordResetInput = {
  phoneNumber: string
}

export type RequestPasswordResetResult = {
  message: string
}
