const express = require('express')
const cors =require('cors')
const app = express()
const port = process.env.PORT || 3000;

const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
require('dotenv').config()

// middleware
app.use(cors());
app.use(express.json());



const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASSWORD}@cluster0.bgtndit.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});

async function run() {
  try {
    // Connect the client to the server	(optional starting in v4.7)
    await client.connect();

const roomsCollection =client.db('ph-project-11').collection('rooms')

const bookingCollection =client.db('ph-project-11').collection('booking')

// rooms api
// all rooms
app.get('/rooms', async (req, res) => {
  const cursor = roomsCollection.find();
  const result = await cursor.toArray();
  console.log(result)
  res.send(result);
});

// single room
app.get('/rooms/:id',async(req,res)=>{
  const id =req.params.id;
  const query = {_id: new ObjectId(id)};
  const result = await roomsCollection.findOne(query)
  res.send(result)
})

// booking application

app.post('/booking',async(req,res)=>{
  const booking=req.body;
  
   if (!booking?.roomId || !booking?.userEmail || !booking?.date) {
        return res.status(400).json({ message: "Missing booking data" });
      }
  const result=await bookingCollection.insertOne(booking)
   res.status(201).json({
        message: "Booking successful",
        bookingId: result.insertedId,
      });
})


    // Send a ping to confirm a successful connection
    await client.db("admin").command({ ping: 1 });
    console.log("Pinged your deployment. You successfully connected to MongoDB!");
  } finally {
    // Ensures that the client will close when you finish/error
    // await client.close();
  }
}
run().catch(console.dir);






app.get('/', (req, res) => {
  res.send('ph-project is cooking')
})

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`)
})
