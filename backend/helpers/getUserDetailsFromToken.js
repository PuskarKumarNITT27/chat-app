const jwt = require("jsonwebtoken");
const UserModel = require("../models/UserModel");

const getUserDetailsFromToken = async (token) => {
    if(!token){
        return {
            message: "Session expired",
            logout: true
        }
    }

    try{
        const decode = jwt.verify(token,process.env.JWT_SECRET_KEY);
        const user = await UserModel.findById(decode.id).select("-password");

        if(!user){
            return {
                message: "Session expired",
                logout: true
            }
        }

        return user;
    } catch(err){
        // invalid or expired token
        return {
            message: "Session expired",
            logout: true
        }
    }
}

module.exports = getUserDetailsFromToken;