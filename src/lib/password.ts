import bcrypt from "bcryptjs";
import { SALT_ROUNDS } from "@/lib/password-policy";

export { PASSWORD_MIN_LENGTH, SALT_ROUNDS } from "@/lib/password-policy";

export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, SALT_ROUNDS);
}
