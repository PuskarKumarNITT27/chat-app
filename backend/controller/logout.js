async function logout(req,res){
    try{
        const cookieOptions = {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: process.env.NODE_ENV === "production" ? "None" : "Lax"
        }

        return res.cookie('token','',cookieOptions).status(200).json({
            message: "Logged Out",
            success: true
        })

    }catch (err){
        return res.status(500).json({
            message: err.message || err,
            error: true
        })
    }
}
module.exports = logout;