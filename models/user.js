import database from "infra/database.js";
import { ValidationError, NotFoundError } from "infra/errors.js";

async function findByUsername(username) {
  const userFound = await runSelectQuery(username);
  return userFound;

  async function runSelectQuery(username) {
    const result = await database.query({
      text: `SELECT
              *
            FROM
              users
            WHERE
              LOWER(username) = LOWER($1)
            LIMIT 1
            ;`,
      values: [username],
    });
    if (result.rowCount === 0) {
      throw new NotFoundError({
        message: "Usuário não encontrado.",
        action: "Por favor, verifique o username e tente novamente.",
      });
    }
    return result.rows[0];
  }
}

async function create(userInputValues) {
  // await validateUniqueEmail(userInputValues.email);

  await validateUniqueUser(userInputValues.username, userInputValues.email);

  const newUser = await runInsertQuery(userInputValues);
  return newUser;

  async function validateUniqueUser(username, email) {
    const result = await database.query({
      text: `SELECT 
              username, email
            FROM
              users
            WHERE
              LOWER(username) = LOWER($1)
            OR
              LOWER(email) = LOWER($2)
            LIMIT 1
            ;`,
      values: [username, email],
    });

    if (result.rowCount > 0) {
      const existingUser = result.rows[0];

      if (existingUser.username.toLowerCase() === username.toLowerCase()) {
        throw new ValidationError({
          message: "Esse username já existe.",
          action: "Por favor, utilize outro username.",
        });
      } else if (existingUser.email.toLowerCase() === email.toLowerCase()) {
        throw new ValidationError({
          message: "Esse e-mail já existe.",
          action: "Por favor, utilize outro e-mail.",
        });
      }
    }
  }

  async function runInsertQuery(userInputValues) {
    const result = await database.query({
      text: `INSERT INTO 
                users (username, email, password) 
              VALUES 
                ($1, $2, $3)
              RETURNING 
                *
            `,
      values: [
        userInputValues.username,
        userInputValues.email,
        userInputValues.password,
      ],
    });
    return result.rows[0];
  }
}
const user = {
  create,
  findByUsername,
};

export default user;
