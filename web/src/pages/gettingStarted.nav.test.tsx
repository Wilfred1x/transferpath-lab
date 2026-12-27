import { describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { render, screen, fireEvent } from '@testing-library/react'
import { ProfileProvider } from '../context/ProfileContext'
import { GettingStarted } from './GettingStarted'

const navigateMock = vi.fn()

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom')
  return {
    ...actual,
    useNavigate: () => navigateMock,
  }
})

describe('GettingStarted demo import', () => {
  it('navigates to dashboard after loading demo', () => {
    navigateMock.mockClear()
    render(
      <MemoryRouter initialEntries={['/getting-started']}>
        <ProfileProvider>
          <Routes>
            <Route path="getting-started" element={<GettingStarted />} />
          </Routes>
        </ProfileProvider>
      </MemoryRouter>,
    )
    const btn = screen.getAllByRole('button', { name: /import into dashboard/i })[0]!
    fireEvent.click(btn)
    expect(navigateMock).toHaveBeenCalledWith('/dashboard')
  })
})