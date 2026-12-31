import type {
  ApiError,
  ApplicationRequest,
  ApplicationResponse,
  CardType,
  PinChangeRequest,
} from './types'

const MOCK_FIRST_TIME_PIN = '0000'

// README "Credit score", without the stored-score rule: the mock stores nothing.
export function calculateScore(
  request: Pick<ApplicationRequest, 'annualSalaryUsd' | 'existingCardCount'>,
): number {
  if (request.existingCardCount >= 2) return 300
  if (request.annualSalaryUsd > 200_000) return 500
  if (request.annualSalaryUsd >= 50_000) return 150
  return 50
}

// README "Decision".
export function decide(
  score: number,
): Pick<ApplicationResponse, 'status' | 'cardType' | 'creditLimitUsd'> {
  if (score >= 500) return approved('PLATINUM', 40_000)
  if (score >= 300) return approved('GOLD', 20_000)
  if (score >= 150) return approved('VISA', 10_000)
  return {
    status: score >= 50 ? 'DOCUMENTS_REQUIRED' : 'REJECTED',
    cardType: null,
    creditLimitUsd: null,
  }
}

function approved(cardType: CardType, creditLimitUsd: number) {
  return { status: 'APPROVED' as const, cardType, creditLimitUsd }
}

// 16 digits that pass the Luhn check. Fake test data.
function createCardNumber(): string {
  const digits = [4, ...Array.from({ length: 14 }, () => Math.floor(Math.random() * 10))]
  const sum = digits.reduce((total, digit, index) => {
    if (index % 2 === 1) return total + digit
    const doubled = digit * 2
    return total + (doubled > 9 ? doubled - 9 : doubled)
  }, 0)
  return [...digits, (10 - (sum % 10)) % 10].join('')
}

export async function submitApplication(
  request: ApplicationRequest,
): Promise<ApplicationResponse> {
  const score = calculateScore(request)
  const decision = decide(score)
  const isApproved = decision.status === 'APPROVED'
  return {
    applicationId: crypto.randomUUID(),
    score,
    ...decision,
    cardNumber: isApproved ? createCardNumber() : null,
    firstTimePin: isApproved ? MOCK_FIRST_TIME_PIN : null,
  }
}

export async function changePin(request: PinChangeRequest): Promise<void> {
  if (request.firstTimePin === MOCK_FIRST_TIME_PIN) return
  const error: ApiError = {
    status: 422,
    code: 'CARD_DETAILS_MISMATCH',
    message: 'The card details do not match our records.',
    fieldErrors: [],
  }
  throw error
}
