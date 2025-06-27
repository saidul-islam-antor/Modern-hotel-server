
require('dotenv').config()
const express = require('express')
const cors =require('cors')

const app = express()
const port = process.env.PORT || 3000;

const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');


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
const reviewCollection = client.db('ph-project-11').collection('reviews');


// rooms api
// all rooms
app.get('/rooms', async (req, res) => {
  const cursor = roomsCollection.find();
  const result = await cursor.toArray();
 
  res.send(result);
});

// single room
app.get('/rooms/:id',async(req,res)=>{
  const id =req.params.id;
  const query = {_id: new ObjectId(id)};
  const result = await roomsCollection.findOne(query)
  res.send(result)
})

//   top 6 room 
app.get("/room/top-rated", async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 6;

    const topRooms = await reviewCollection.aggregate([
      {
        $group: {
          _id: "$roomId", // group by roomId
          averageRating: { $avg: "$rating" },
          totalReviews: { $sum: 1 }
        }
      },
      {
        $sort: { averageRating: -1 }
      },
      {
        $addFields: {
          roomObjectId: { $toObjectId: "$_id" } // convert string to ObjectId
        }
      },
      {
        $lookup: {
          from: "rooms",
          localField: "roomObjectId",
          foreignField: "_id",
          as: "room"
        }
      },
      { $unwind: "$room" },
      {
        $project: {
          _id: 0,
          roomId: "$_id",
          title: "$room.title",
          image: "$room.image",
          price: "$room.price",
          description: "$room.description",
          status: "$room.status",
          averageRating: 1,
          totalReviews: 1
        }
      },
      { $limit: limit }
    ]).toArray();

    res.json(topRooms);
  } catch (error) {
    console.error("Top-rated route error:", error);
    res.status(500).json({ message: "Failed to fetch top rated rooms" });
  }
});

// booking application

app.get('/bookings',async(req,res)=>{
  const email=req.query.email;
  
  const query ={
    userEmail:email
  }
  const result = await bookingCollection.find(query).toArray()
  res.send(result)
})


app.post('/booking',async(req,res)=>{
  const booking=req.body;
  
   if (!booking?.roomId || !booking?.userEmail || !booking?.date) {
        return res.status(400).json({ message: "Missing booking data" });
      }
try{
  const room =await roomsCollection.findOne({
    _id:new ObjectId(booking.roomId)
  })

if(!room){
  return res.status(404).json({
    message:"Room not found"
  })
}
if(room.status === "unavailable"){
  return res.status(404).json({
    message:"Room already booked"
  })
  
}
  const result=await bookingCollection.insertOne(booking)
   

      await roomsCollection.updateOne(
        {_id: new ObjectId(booking.roomId)},
        {$set:{status:"unavailable"}}
      )
      res.status(201).json({
        message: "Booking successful",
        bookingId: result.insertedId,
      });
      

      }catch (error) {
    console.error("Booking Error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
      
})




app.get('/bookings/:id',async(req,res)=>{
  const id =req.params.id;
  const query ={_id: new ObjectId(id)}
  const result = await bookingCollection.findOne(query);
  res.send(result)
})

app.patch('/bookings/:id', async (req, res) => {
  const { id } = req.params;
  const date = req.body.date;

  console.log("Updating booking ID:", id);
  console.log("New date:", date);

  try {
    const result = await bookingCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: { date: date } }
    );

    if (result.modifiedCount > 0) {
      res.json({ message: 'Booking date updated successfully' });
    } else {
      res.status(400).json({ message: 'Failed to update booking' });
    }
  } catch (error) {
    console.error("Error in PATCH /bookings/:id:", error);
    res.status(500).json({ message: 'Internal server error' });
  }
})


app.delete('/bookings/:id',async(req,res)=>{
  const id =req.params.id;
  const query ={_id: new ObjectId(id)}
  const booking =await bookingCollection.findOne({_id: new ObjectId(id)})
if(!booking){
  return res.status(404).json({message:"Booking not found"})
}
  const result = await bookingCollection.deleteOne(query);
 await roomsCollection.updateOne(
        {_id: new ObjectId(booking.roomId)},
        {$set:{status:"available"}}
      )

  res.send(result)
})



// review api

app.get('/reviews/:roomId', async (req, res) => {
  const { roomId } = req.params;

  const result = await reviewCollection
    .find({ roomId })
    .sort({ createdAt: -1 }) // latest first
    .toArray();

  res.send(result);
});



app.post('/reviews', async (req, res) => {
  const review = req.body;

  if (!review.roomId || !review.userEmail || !review.comment || !review.rating) {
    return res.status(400).json({ message: "Missing review data" });
  }

  review.createdAt = new Date(); // add timestamp
  const result = await reviewCollection.insertOne(review);

  res.status(201).json({
    message: "Review added",
    reviewId: result.insertedId
  });
});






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
