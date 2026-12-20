import { render, screen, fireEvent } from '@testing-library/react';
import App from './App';
import { route, projectPath } from './routes';
import yut from './yut.json';

jest.mock('./api', () => ({ api: () => new Promise(() => {}) }));

test('article links support navigation and direct loads without waiting for the API', () => {
  window.scrollTo = jest.fn();
  const view = render(<App initialProjects={[yut]} />);
  const link = screen.getAllByRole('link', {name:yut.title})[0];
  expect(link).toHaveAttribute('href', '/projects/yut');
  fireEvent.click(link);
  expect(window.location.pathname).toBe('/projects/yut');
  expect(screen.getByRole('heading', {name:yut.title,level:1})).toBeInTheDocument();
  view.unmount();
  const article = render(<App path="/projects/yut/" initialProjects={[yut]} />);
  expect(article.container.querySelectorAll('.prose-content img')).toHaveLength(26);
});

test('draft URLs do not display the body', () => {
  render(<App path="/projects/15" initialProjects={[{...yut, id:15, status:"draft"}]} />);
  expect(screen.getByText("Page not found")).toBeInTheDocument();
  expect(screen.queryByText(yut.title)).toBeNull();
  expect(route(projectPath(15))).toEqual({page:"projects", id:15});
});
