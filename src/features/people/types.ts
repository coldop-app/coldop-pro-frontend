export type FarmerStorageLink = {
  _id: string
  farmerId?: string
  coldStorageId?: string
  linkedById?: string
  accountNumber: number
  name: string
  address: string
  mobileNumber: string
  isActive: boolean
  costPerBag: number
  createdAt?: string
  updatedAt?: string
}
