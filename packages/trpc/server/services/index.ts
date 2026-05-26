import UserService from "@repo/services/user";
import EmailService from "@repo/services/email";
import OtpService from "@repo/services/otp";

export const otpService = new OtpService();
const emailService = new EmailService();

export const userService = new UserService({
    otpService,
    emailService,
});
