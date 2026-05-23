import UserService from "@repo/services/user";
import EmailService from "@repo/services/email";
import OtpService from "@repo/services/otp";

const emailService = new EmailService();

export const otpService = new OtpService(emailService);
export const userService = new UserService();
