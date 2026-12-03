import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';

/**
 * Custom reusable withRouter Higher-Order Component for React Router DOM v7.
 * Injects navigate, location, params, and searchParams (plus setSearchParams) into wrapped components.
 */
export function withRouter(Component) {
  function ComponentWithRouterProp(props) {
    const navigate = useNavigate();
    const location = useLocation();
    const params = useParams();
    const [searchParams, setSearchParams] = useSearchParams();

    return (
      <Component
        {...props}
        router={{ navigate, location, params, searchParams, setSearchParams }}
        navigate={navigate}
        location={location}
        params={params}
        searchParams={searchParams}
        setSearchParams={setSearchParams}
      />
    );
  }

  ComponentWithRouterProp.displayName = `withRouter(${Component.displayName || Component.name || 'Component'})`;
  return ComponentWithRouterProp;
}

export default withRouter;
