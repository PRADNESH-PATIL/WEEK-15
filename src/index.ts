import express from "express";
import { random } from './utils';
import cors from "cors";
import jwt from "jsonwebtoken";
import { JWT_PASSWORD } from "./config";
import { ContentModel, UserModel ,LinkModel} from "./db";
import { usermiddleWare } from "./middleware";
const app = express();
app.use(express.json());
app.use(cors({
    origin: "http://localhost:5173",
    credentials: true
  }));
  

app.post("/api/v1/signup", async (req, res) => {
    // use zod validation , hash password
    const username = req.body.username;
    const password = req.body.password;

    try {
        await UserModel.create({
            username: username,
            password: password
        })
        res.json({
            message: "User Signed up"
        })
    }
    catch (e) {
        res.status(411).json({
            message: "User already exists"
        })
    }
})

app.post("/api/v1/signin", async (req, res) => {
    const username = req.body.username;
    const password = req.body.password;
    const existingUser = await UserModel.findOne({
        username,
        password
    })
    if (existingUser) {
        const token = jwt.sign({
            id: existingUser.id
        }, JWT_PASSWORD)
        res.json({
            token
        })
    }
    else {
        res.status(403).json({
            message: "Incorrect Credentials or User Doesn't Exists"
        })
    }
})

app.post("/api/v1/content", usermiddleWare, async (req, res) => {
    const link = req.body.link;
    const type = req.body.type;

    await ContentModel.create({
        link,
        type,
        tittle: req.body.title,
        userId: req.userId,
        tags: []
    })
    res.json({
        message: "Content Added"
    })
})


app.get("/api/v1/content", usermiddleWare, async (req, res) => {
    // @ts-ignore
    const userId = req.userId;
    const content = await ContentModel.find({
        userId: userId
    }).populate("userId", "username")
    res.json({
        content
    })
})

app.delete("/api/v1/content", usermiddleWare, async (req, res) => {
    const contentId = req.body.contentId;
    await ContentModel.deleteMany({
        contentId,
        //@ts-ignore
        userId: req.userId
    })
    res.json({
        message: "Deleted"
    })
})


/*
app.get("/api/v1/content/title", usermiddleWare, async (req, res) => {
    //@ts-ignore
    const userId = req.userId;
    const searchValue = req.query.searchValue;
    const contents = await ContentModel.find({
        userId: userId,
        tittle: {
            $regex: searchValue
        }
    }).populate("userId", "username")
    res.json({
        contents
    })
})
*/

app.post("/api/v1/brain/:share",usermiddleWare,async(req, res) => {
    const share = req.body.share;
    if (share) {
        const existingLink = await LinkModel.findOne({
            userId: req.userId
        });

        if (existingLink) {
            res.json({
                hash: existingLink.hash
            })
            return;
        }
        const hash = random(10);
        await LinkModel.create({
            userId: req.userId,
            hash: hash
        })

        res.json({
            hash
        })
    } else {
        await LinkModel.deleteOne({
            userId: req.userId
        });

        res.json({
            message: "Removed link"
        })
    }

})

app.get("/api/v1/brain/:shareLink",async(req, res) => {
    const hash = req.params.shareLink;

    const link = await LinkModel.findOne({
        hash
    });

    if (!link) {
        res.status(411).json({
            message: "Sorry incorrect input"
        })
        return;
    }
    // userId
    const content = await ContentModel.find({
        userId: link.userId
    })

    console.log(link);
    const user = await UserModel.findOne({
        _id: link.userId
    })

    if (!user) {
        res.status(411).json({
            message: "user not found, error should ideally not happen"
        })
        return;
    }

    res.json({
        username: user.username,
        content: content
    })
})

app.listen(3000);