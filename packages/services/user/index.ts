import { createUserWithEmailAndPasswordInput, type CreateUserWithEmailAndPasswordInputType } from "./model";
import { db } from "@repo/database";

class UserService {
    private getUserByEmail(email: string){
    }

    public createUserWithEmailAndPassword(input: CreateUserWithEmailAndPasswordInputType){
        const {email, firstName, lastName} = createUserWithEmailAndPasswordInput.parse(input);

    }
}

export default UserService;