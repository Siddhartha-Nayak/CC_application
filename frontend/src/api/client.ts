import axios from 'axios'
import * as mock from './mock'
import type {
  ApiError,
  ApplicationRequest,
  ApplicationResponse,
  PinChangeRequest,
} from './types'

const useMock = import.meta.env.VITE_USE_MOCK === 'true'

function hasApiErrorBody(body: unknown): body is Omit<ApiError, 'fieldErrors'> & Partial<ApiError> {
  return (
    typeof body === 'object' &&
    body !== null &&
    'code' in body &&
    typeof body.code === 'string' &&
    'message' in body &&
    typeof body.message === 'string'
  )
}

// Builds a new object, so the request (which can hold a PIN) is not carried in the error.
function toApiError(error: unknown): ApiError {
  if (axios.isAxiosError(error) && !error.response) {
    return {
      status: 0,
      code: 'NETWORK_ERROR',
      message: 'We could not reach the server. Check your connection and try again.',
      fieldErrors: [],
    }
  }
  const response = axios.isAxiosError(error) ? error.response : undefined
  const body: unknown = response?.data
  if (response && hasApiErrorBody(body)) {
    return {
      status: response.status,
      code: body.code,
      message: body.message,
      fieldErrors: Array.isArray(body.fieldErrors) ? body.fieldErrors : [],
    }
  }
  return {
    status: response?.status ?? 500,
    code: 'INTERNAL_ERROR',
    message: 'Something went wrong. Please try again later.',
    fieldErrors: [],
  }
}

async function post<T>(url: string, request: unknown): Promise<T> {
  try {
    const response = await axios.post<T>(url, request)
    return response.data
  } catch (error) {
    throw toApiError(error)
  }
}

export async function submitApplication(
  request: ApplicationRequest,
): Promise<ApplicationResponse> {
  if (useMock) return mock.submitApplication(request)
  return post<ApplicationResponse>('/api/applications', request)
}

export async function changePin(request: PinChangeRequest): Promise<void> {
  if (useMock) return mock.changePin(request)
  await post<void>('/api/cards/pin', request)
}
