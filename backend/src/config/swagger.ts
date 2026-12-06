import { Express } from "express";
import swaggerUi from "swagger-ui-express";

const bearer = [{ bearerAuth: [] }];

/** Generate the five standard CRUD paths for a resource. */
function crudPaths(tag: string, base: string) {
  return {
    [base]: {
      get: { tags: [tag], summary: `List ${tag}`, security: bearer, parameters: [
        { name: "page", in: "query", schema: { type: "integer" } },
        { name: "pageSize", in: "query", schema: { type: "integer" } },
        { name: "search", in: "query", schema: { type: "string" } },
      ], responses: { 200: { description: "Paginated list" } } },
      post: { tags: [tag], summary: `Create ${tag}`, security: bearer, responses: { 201: { description: "Created" }, 403: { description: "Forbidden" } } },
    },
    [`${base}/{id}`]: {
      get: { tags: [tag], summary: `Get ${tag}`, security: bearer, responses: { 200: { description: "OK" }, 404: { description: "Not found" } } },
      patch: { tags: [tag], summary: `Update ${tag}`, security: bearer, responses: { 200: { description: "Updated" } } },
      delete: { tags: [tag], summary: `Delete ${tag}`, security: bearer, responses: { 200: { description: "Deleted" } } },
    },
  };
}

export const openApiDocument = {
  openapi: "3.0.3",
  info: { title: "FastBooking API", version: "1.0.0", description: "Multi-tenant service booking & business management platform." },
  servers: [{ url: "/api" }],
  components: { securitySchemes: { bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" } } },
  paths: {
    "/auth/register": { post: { tags: ["auth"], summary: "Register (customer self-signup)", responses: { 201: { description: "Created" } } } },
    "/auth/login": { post: { tags: ["auth"], summary: "Login", responses: { 200: { description: "Token" }, 401: { description: "Invalid" } } } },
    "/health": { get: { tags: ["health"], summary: "Health", responses: { 200: { description: "ok" } } } },
    ...crudPaths("businesses", "/businesses"),
    ...crudPaths("branches", "/branches"),
    ...crudPaths("services", "/services"),
    ...crudPaths("employees", "/employees"),
    ...crudPaths("resources", "/resources"),
    ...crudPaths("customers", "/customers"),
    "/availability": { get: { tags: ["availability"], summary: "Compute available slots", security: bearer, parameters: [
      { name: "branchId", in: "query", required: true, schema: { type: "string" } },
      { name: "serviceId", in: "query", required: true, schema: { type: "string" } },
      { name: "date", in: "query", required: true, schema: { type: "string", format: "date" } },
      { name: "employeeId", in: "query", schema: { type: "string" } },
    ], responses: { 200: { description: "Slots" } } } },
    "/bookings/hold": { post: { tags: ["bookings"], summary: "Hold a reservation", security: bearer, responses: { 201: { description: "Held" }, 409: { description: "Slot taken" } } } },
    "/bookings": { post: { tags: ["bookings"], summary: "Create/confirm booking", security: bearer, responses: { 201: { description: "Created" } } } },
    "/payments/intent": { post: { tags: ["payments"], summary: "Create payment intent", security: bearer, responses: { 200: { description: "Intent" } } } },
    "/payment/webhook/{provider}": { post: { tags: ["payments"], summary: "Provider webhook (idempotent)", responses: { 200: { description: "Processed" }, 400: { description: "Bad signature" } } } },
  },
};

export function mountSwagger(app: Express) {
  app.get("/api/docs.json", (_req, res) => res.json(openApiDocument));
  app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(openApiDocument));
}
