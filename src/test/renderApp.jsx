import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import App from "../App";
import { CartProvider } from "../context/CartContext";
import { AuthProvider } from "../context/AuthContext";

// renders the whole app at a given route, same providers as main.jsx
export function renderApp(route = "/") {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <AuthProvider>
        <CartProvider>
          <App />
        </CartProvider>
      </AuthProvider>
    </MemoryRouter>
  );
}
