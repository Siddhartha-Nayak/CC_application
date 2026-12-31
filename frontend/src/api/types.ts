export type DocumentType = 'PASSPORT' | 'PAN'
export type EmploymentType = 'SALARIED' | 'SELF_EMPLOYED'
export type ApplicationStatus = 'APPROVED' | 'DOCUMENTS_REQUIRED' | 'REJECTED'
export type CardType = 'PLATINUM' | 'GOLD' | 'VISA'

export interface ApplicationRequest {
  fullName: string
  dateOfBirth: string // YYYY-MM-DD
  email: string
  phone: string
  employmentType: EmploymentType
  employerName: string
  annualSalaryUsd: number
  existingCardCount: number
  documentType: DocumentType
  documentNumber: string
}

export interface ApplicationResponse {
  applicationId: string
  status: ApplicationStatus
  score: number
  cardType: CardType | null
  creditLimitUsd: number | null
  cardNumber: string | null
  firstTimePin: string | null
}

export interface PinChangeRequest {
  cardNumber: string
  firstTimePin: string
  documentNumber: string
  newPin: string
  confirmPin: string
}

export interface ApiError {
  status: number
  code: string
  message: string
  fieldErrors: { field: string; message: string }[]
}
