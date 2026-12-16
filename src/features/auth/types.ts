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

export type SessionUser = AuthUser & {
  companyRole: 'owner' | null
}

export type AuthSession = {
  id: string
  token: string
  userId: string
  expiresAt: string
  createdAt: string
  updatedAt: string
  ipAddress: string | null
  userAgent: string | null
  impersonatedBy: string | null
  activeOrganizationId: string | null
}

export type GetSessionResult = {
  session: AuthSession
  user: SessionUser
} | null

export type RequestPasswordResetInput = {
  phoneNumber: string
}

export type RequestPasswordResetResult = {
  message: string
}

export type CommodityPreference = {
  name: string
  varieties: string[]
  sizes: string[]
}

export type StockFilterPreference = {
  enabled: boolean
  options: string[]
}

export type Preferences = {
  _id: string
  commodities: CommodityPreference[]
  reportFormat: string
  showFinances: boolean
  showViewFilters?: boolean
  labourCost: number
  stockFilter?: StockFilterPreference
  customMarka?: boolean
  markaType?: string
  customFields: Record<string, unknown>
  createdAt: string
  updatedAt: string
}

export type Chamber = {
  name: string
  capacity: number
}

export type StorageLayoutFloor = {
  _id?: string
  name: string
  capacity: number
}

export type StorageLayoutChamber = {
  _id?: string
  name: string
  floors: StorageLayoutFloor[]
}

export type ColdStorage = {
  _id: string
  preferencesId: string
  name: string
  address: string
  mobileNumber: string
  capacity: number
  chambers?: Chamber[]
  storageLayout?: StorageLayoutChamber[]
  imageUrl: string
  isPaid: boolean
  isActive: boolean
  plan: string
  createdAt: string
  updatedAt: string
}
