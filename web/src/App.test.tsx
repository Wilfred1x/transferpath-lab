import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('App', () => {
  it('renders navigation brand', () => {
    render(<App />)
    expect(screen.getByRole('link', { name: /TransferPath Lab v1\.1\.3/i })).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: /Primary/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /^Home$/i })).toBeInTheDocument()
  })
})