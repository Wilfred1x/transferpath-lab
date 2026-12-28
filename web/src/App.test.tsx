import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('App', () => {
  it('renders navigation brand and workspace nav', () => {
    render(<App />)
    expect(screen.getByRole('link', { name: /TransferPath Lab v1\.3\.0/i })).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: /Primary workspaces/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /^Overview$/i })).toBeInTheDocument()
  })
})