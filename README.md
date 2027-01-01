# Iris Scan

Log in by looking at your webcam. A React page finds your eyes with MediaPipe FaceMesh, turns their shape into 128 numbers, and an Express API compares them with the ones you registered.

**[Live demo](https://iris-scan.netlify.app/)**. The server sleeps when nobody uses it, so the first try can take up to a minute.

![tests](https://github.com/ADITYABHURAN/Iris-Scan-Detection/actions/workflows/test.yml/badge.svg)

> This is a learning project, not a security product. It measures the shape of the eye area, not the pattern inside the iris, which a webcam can't see clearly. Don't use it to protect anything.

## How it works

1. FaceMesh finds 478 points on the face, 10 of them on the irises.
2. The page keeps 62 points around the eyes, brows and irises. It moves, rotates and scales them so the outer eye corners always line up. This way, where you sit and how you hold your head matter much less.
3. Their positions, plus four sizes, make 128 numbers. Only these numbers are sent, never the video.
4. The API measures the average difference from the registered numbers and accepts the login if it is small enough.

## Results

Tested on 3,000 pairs of computer-made faces, with the head moving, leaning and changing distance between shots:

| | Right person accepted | Wrong person accepted |
|---|---|---|
| First version (cosine similarity on raw positions) | 25% | 24% |
| Current version | 100% | 0.9% |

The first version mostly compared where the face was in the frame. Lining up the points first fixed that.

**These faces are synthetic.** Real faces blink, smile and turn sideways, so expect worse results. I haven't measured it on real people yet.

## Run it

You need Node 22+ and a MongoDB database.

```bash
cd backend
npm install
cp .env.example .env   # then set MONGODB_URI
npm start
```

```bash
cd frontend
npm install
npm start
```

Open http://localhost:3000 and allow the camera.

## API

| Call | Body | Result |
|---|---|---|
| `POST /api/register` | `username`, `irisEmbedding`, `embeddingVersion` | 201, or 409 if the name is taken |
| `POST /api/login` | the same | 200, or 401 if the eyes don't match |
| `GET /api/health` | | 200 |

## Tests

```bash
cd backend && npm install && npm test
```

They check that the same face matches, that different faces don't, and every register and login rule. No database or camera needed.

## Limits

- No check that a real person is there, so a photo may work.
- No session or token after login.
- No limit on login attempts.

Built with React, MediaPipe FaceMesh, Express and MongoDB. Hosted on Netlify and Render.

## License

MIT
