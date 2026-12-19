import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { getCharacters } from './api/characters';

vi.mock('./api/characters', () => ({
  getCharacters: vi.fn(),
}));

const character = {
  id: 1,
  name: 'Rick Sanchez',
  status: 'Alive',
  species: 'Human',
  image: 'rick.png',
};

beforeEach(() => {
  getCharacters.mockReset();
  getCharacters.mockResolvedValue({
    results: [character],
    info: { pages: 3 },
  });
});

afterEach(() => {
  cleanup();
});

describe('App', () => {
  it('shows loading, then displays cards after the response', async () => {
    let resolveRequest;
    getCharacters.mockImplementation(
      () => new Promise((resolve) => {
        resolveRequest = resolve;
      }),
    );

    render(<App />);
    expect(screen.getByText('Завантаження...')).toBeInTheDocument();

    await act(async () => {
      resolveRequest({ results: [character], info: { pages: 3 } });
    });

    expect(await screen.findAllByRole('heading', { level: 2 })).toHaveLength(1);
  });

  it('searches by name after submitting the search form', async () => {
    const user = userEvent.setup();
    render(<App />);

    await screen.findByRole('heading', { name: 'Rick Sanchez' });
    await user.type(screen.getByLabelText('Пошук за ім’ям'), 'Morty');
    await user.click(screen.getByRole('button', { name: 'Знайти' }));

    expect(getCharacters).toHaveBeenCalledWith({
      name: 'Morty',
      status: '',
      page: 1,
    });
  });

  it('updates the character list when the status filter changes', async () => {
    const user = userEvent.setup();
    render(<App />);

    await screen.findByRole('heading', { name: 'Rick Sanchez' });
    await user.selectOptions(screen.getByLabelText('Статус'), 'dead');

    expect(getCharacters).toHaveBeenCalledWith({
      name: '',
      status: 'dead',
      page: 1,
    });
  });

  it('disables Back on the first page and changes page with Next', async () => {
    const user = userEvent.setup();
    render(<App />);

    await screen.findByRole('heading', { name: 'Rick Sanchez' });
    expect(screen.getByRole('button', { name: 'Назад' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Вперед' }));

    expect(getCharacters).toHaveBeenCalledWith({
      name: '',
      status: '',
      page: 2,
    });
  });

  it('shows a message for an empty result', async () => {
    getCharacters.mockResolvedValue({ results: [], info: { pages: 1 } });
    render(<App />);

    expect(await screen.findByText('Нічого не знайдено')).toBeInTheDocument();
  });

  it('shows an alert for a network error and retries the request', async () => {
    const user = userEvent.setup();
    getCharacters
      .mockRejectedValueOnce(new Error('Не вдалося завантажити персонажів'))
      .mockResolvedValueOnce({ results: [character], info: { pages: 3 } });

    render(<App />);
    expect(await screen.findByRole('alert')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Повторити' }));

    expect(await screen.findByRole('heading', { name: 'Rick Sanchez' })).toBeInTheDocument();
    expect(getCharacters).toHaveBeenCalledTimes(2);
  });
});
