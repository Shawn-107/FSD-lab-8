# Lab 8 · VulnWatch full stack REST API

Lab 8 continues the software watchlist from Labs 5 and 6. The React client uses Axios to call an Express REST API. The server routes each request to a controller, which validates input and calls the SQLite database. The client displays the returned records or an error message.

## Run locally

Use Node.js 22.13+ and run these commands from the `Lab8` folder.

```powershell
npm.cmd ci
npm.cmd run dev
```

Open [the watchlist](http://127.0.0.1:5180/). The [API](http://127.0.0.1:3008/api/items) runs on port 3008. These ports are separate from Lab 7. To start processes individually, run `npm.cmd start` (Express) and `npm.cmd run client` (Vite) in separate terminals. Stop the development command with Ctrl+C.

The included `server/database/database.db` contains three example software records. The server uses Node's built-in `node:sqlite` driver and creates the table automatically if the file is missing. Set `LAB8_DB_PATH` to use a different SQLite file. For a custom API address, set `VITE_LAB8_API_URL` in the client environment and use `LAB8_API_PORT` and `LAB8_CLIENT_ORIGIN` on the server as needed. The default CORS origin is `http://127.0.0.1:5180`.

## API

| Operation | Endpoint | Success |
| --- | --- | --- |
| List | `GET /api/items` | 200 |
| Filter | `GET /api/items?category=Framework&environment=Production&q=react` | 200 |
| Read by path parameter | `GET /api/items/:id` | 200 |
| Create | `POST /api/items` | 201 |
| Update | `PUT /api/items/:id` | 200 |
| Delete | `DELETE /api/items/:id` | 204 |

Category and environment filters match exact allowed values. The `q` query searches text fields and can be combined with both dropdown filters. The React router also uses `/items/:id` to load an individual record from the API. The API returns 400 for invalid input, 404 for missing records, and 409 when the same product, vendor, and version already exist in the same environment. Notes are optional.

## Demonstration and submission

1. Add a software record and reload to show it persists in SQLite.
2. Search by name and select a category. Show the query string in the address bar.
3. Click a product name to open its details and show the record ID in the path.
4. Edit the version. Use **Keep record** to cancel a deletion, then confirm deletion.
5. Try a duplicate or whitespace-only product to show validation.
6. Import `VulnWatch-Lab8.postman_collection.json` into Postman and run the requests in order against the local server. The first request stores its new ID for subsequent requests, and the collection deletes the demonstration record at the end.

| Deliverable | Location |
| --- | --- |
| React, Router, Axios, and Tailwind source | `client/` |
| Express entry point and CORS setup | `server/server.js` and `server/app.js` |
| Routes, controllers, and validation | `server/routes/`, `server/controllers/`, `server/models/` |
| SQLite adapter and database file | `server/database/` |
| API and CRUD screenshots | `evidence/` |

`npm.cmd test` checks API behavior and SQLite persistence. `npm.cmd run build` compiles the client. `npm.cmd run test:ui` uses Edge, separate test ports, and an isolated database to reproduce the screenshots. The API screenshot records live requests executed by Playwright. GitHub publication is recommended and deployment is a bonus.
