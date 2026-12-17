import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { auth, logIn } from "../../../../test/fakeAuth";
import { App } from "../../../App";

beforeEach(() => {
  window.history.pushState({}, "", "/app");
  logIn();
});

describe("the /app layout", () => {
  it('"Log out" ends the session in Cognito and returns to the Home', () => {
    render(<App />);

    screen.getByRole("button", { name: "Log out" }).click();

    expect(auth.signoutRedirect).toHaveBeenCalledWith({
      extraQueryParams: {
        client_id: "test-client-id",
        logout_uri: `${window.location.origin}/`,
      },
    });
  });
});
