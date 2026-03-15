import { loginHandler, registerHandler } from "./auth.controller.js";

export default async function (app) {
  app.post("/register", registerHandler);
  app.post("/login", loginHandler);
}
