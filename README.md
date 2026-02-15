# 🎯 GoalFlow - Modern Goal Tracking Application

A beautiful, feature-rich goal tracking application built with Next.js, featuring user authentication, detailed analytics, and progress visualization.

## ✨ Features

- **User Authentication** - Secure sign up/sign in with NextAuth.js
- **Goal Management** - Create, track, and delete goals with priorities and deadlines
- **Daily Completion Tracking** - Mark goals complete each day
- **Comprehensive Analytics**
  - Daily completion rate charts (last 30 days)
  - Weekly comparison graphs
  - Day of week performance analysis
  - Individual goal performance tracking
  - Overall statistics dashboard
- **Visual Progress Tracking**
  - GitHub-style heatmap calendar
  - Circular progress indicators
  - Weekly and monthly charts
- **Streak Tracking** - Current and longest streaks for each goal
- **Responsive Design** - Works beautifully on mobile and desktop
- **Dark/Light Mode** - Toggle between themes
- **Data Export** - Export your data to CSV

## 🚀 Deploy to Vercel

### Prerequisites

- A GitHub account
- A Vercel account (free tier works fine)

### Step-by-Step Deployment Guide

#### 1. Prepare Your Repository

1. Create a new GitHub repository
2. Push this code to your repository:

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git
git push -u origin main
```

#### 2. Set Up Vercel Postgres Database

1. Go to [vercel.com](https://vercel.com) and sign in
2. Click "Add New" → "Project"
3. Import your GitHub repository
4. **Before deploying**, go to the "Storage" tab
5. Click "Create Database" → "Postgres" → "Continue"
6. Give your database a name (e.g., "goalflow-db")
7. Select a region close to your users
8. Click "Create"

#### 3. Configure Environment Variables

Vercel will automatically add the database environment variables. You need to add one more:

1. In your Vercel project, go to "Settings" → "Environment Variables"
2. Add the following variable:

```
NEXTAUTH_SECRET
```

To generate a secure secret, run this command in your terminal:

```bash
openssl rand -base64 32
```

Copy the output and paste it as the value for `NEXTAUTH_SECRET`

3. Add `NEXTAUTH_URL`:

```
NEXTAUTH_URL=https://your-project-name.vercel.app
```

(You'll get your actual URL after first deployment, you can update this later)

#### 4. Deploy

1. Click "Deploy" in Vercel
2. Wait for the build to complete (usually 2-3 minutes)
3. Once deployed, click on your project URL
4. Your app should now be live!

#### 5. Initialize Database (One-Time Setup)

After your first deployment:

1. Open your Vercel project dashboard
2. Go to "Storage" → Your Postgres database
3. Click ".sql" tab or "Query"
4. Copy the contents of `schema.sql` from your project
5. Paste and execute the SQL to create tables

Alternatively, the database will be automatically initialized on first API call.

#### 6. Update NEXTAUTH_URL

1. Copy your deployed URL (e.g., `https://your-app.vercel.app`)
2. Go back to "Settings" → "Environment Variables"
3. Update `NEXTAUTH_URL` with your actual URL
4. Redeploy the application

### 🎨 Customization

#### Change Branding

Edit `/app/layout.js`:

```javascript
export const metadata = {
  title: 'Your App Name',
  description: 'Your description',
};
```

Edit `/components/GoalTracker.js` - find "GoalFlow" and replace with your brand name.

#### Change Colors

The main gradient colors are defined in the CSS:
- Primary: `#667eea` to `#764ba2`

Search for these hex codes in `GoalTracker.js` and replace them with your brand colors.

## 🛠️ Local Development

### Prerequisites

- Node.js 18+ installed
- PostgreSQL database (or use Vercel Postgres for development too)

### Setup

1. Clone the repository:

```bash
git clone https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git
cd YOUR_REPO_NAME
```

2. Install dependencies:

```bash
npm install
```

3. Create `.env.local` file:

```bash
cp .env.example .env.local
```

4. Add your environment variables to `.env.local`:

```env
# Get these from Vercel Postgres or your local PostgreSQL
POSTGRES_URL="..."
POSTGRES_PRISMA_URL="..."
POSTGRES_URL_NON_POOLING="..."
POSTGRES_USER="..."
POSTGRES_HOST="..."
POSTGRES_PASSWORD="..."
POSTGRES_DATABASE="..."

# Generate with: openssl rand -base64 32
NEXTAUTH_SECRET="your-secret-here"

NEXTAUTH_URL="http://localhost:3000"
NODE_ENV="development"
```

5. Initialize the database:

Run the SQL from `schema.sql` in your PostgreSQL database.

6. Start the development server:

```bash
npm run dev
```

7. Open [http://localhost:3000](http://localhost:3000)

## 📦 Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Authentication**: NextAuth.js
- **Database**: PostgreSQL (Vercel Postgres)
- **Styling**: CSS-in-JS (styled-jsx)
- **Icons**: Lucide React
- **Deployment**: Vercel

## 🔒 Security Features

- Passwords hashed with bcrypt
- JWT-based session management
- SQL injection protection with parameterized queries
- HTTPS enforced on Vercel
- Environment variables for sensitive data

## 📊 Database Schema

```sql
users (id, email, password, name, created_at)
goals (id, user_id, name, priority, deadline, start_date, created_at, updated_at)
completions (id, goal_id, completion_date, created_at)
```

## 🤝 Contributing

Contributions are welcome! Feel free to open issues or submit pull requests.

## 📄 License

MIT License - feel free to use this project for personal or commercial purposes.

## 🆘 Troubleshooting

### Database Connection Issues

- Ensure all environment variables are correctly set in Vercel
- Check that your database is in the same region as your Vercel project
- Verify the database tables were created (run schema.sql)

### Authentication Not Working

- Verify `NEXTAUTH_SECRET` is set and is a secure random string
- Check that `NEXTAUTH_URL` matches your deployed URL exactly
- Clear browser cookies and try again

### Build Failures

- Check build logs in Vercel dashboard
- Ensure all dependencies are in `package.json`
- Verify Node.js version is 18 or higher

## 📞 Support

For issues or questions:
1. Check the troubleshooting section above
2. Review Vercel deployment logs
3. Check database connection in Vercel Storage tab

## 🎉 Success!

Once deployed, you should be able to:
1. Visit your app URL
2. Click "Sign up" to create an account
3. Start creating and tracking your goals!

## 🔄 Updates and Maintenance

To update your deployed app:

```bash
git add .
git commit -m "Your update message"
git push
```

Vercel will automatically rebuild and deploy your changes!

---

Built with ❤️ using Next.js and Vercel
