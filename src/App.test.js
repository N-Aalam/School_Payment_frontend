import { render, screen } from '@testing-library/react';
import App from './App';

test('renders welcome', () => {
  render(<App />);
  const el = screen.getByText(/Welcome to School Payments Dashboard/i);
  expect(el).toBeInTheDocument();
});
