---
title: "How Eventbrite is scaling development with a distributed frontend architecture"
date: 2024/6/1
description: How Eventbrite split its frontend monolith into 20+ independently deployed Next.js applications with a vertically distributed architecture called Valkyrie.
author:
---

*Note: this is a copy of the original article, written by the Eventbrite frontend team and published on the
Eventbrite engineering blog in June 2024. The original post is no longer online, so it is republished here as an
archive, with its original diagrams. All credit to its authors at Eventbrite.*

## Introduction

As Eventbrite grew, our monolithic frontend started to slow down our development workflows and affect site
performance. We faced slow continuous integration, dependency problems, and an outdated architecture that limited our
progress. To tackle these challenges, we redesigned our frontend using a new architecture we call Valkyrie, which
splits things up more efficiently. In this post, we'll share the challenges we encountered, explain how Valkyrie
works, and discuss the positive effects of this change on our teams and users.

## Challenges with the monolithic architecture

Our monolithic frontend architecture could not keep up with our needs. Here are the primary issues we encountered:

- **Developer Velocity:** Our monolith created challenges for development speed and efficiency. Built on a custom
  server-side rendering (SSR) framework over Django plus a custom React render server, our architecture required
  developers to work with Python for backend data handling and TypeScript for frontend UI rendering (React). This
  setup requires developers to switch between repositories and follow different release lifecycles. This slowed down
  building and testing new features. Our custom development server was also slow and its continuous integration (CI)
  pipeline was overloaded due to the number of teams sending changes to it, taking up to two hours to complete.
- **Cross-Team Dependencies:** Shared dependencies across teams limited our flexibility and slowed down development.
  For example, all teams had to use the same version of React, so upgrading required a coordinated effort across the
  entire frontend team. This process was time-consuming and complicated, delaying independent progress.

Within a large monorepo that uses changesets to manage packages means locking all third-party dependencies,
including React, to the same version. Upgrading one package requires all others to be compatible. For instance, many
of our packages rely on Enzyme for testing, which is not compatible with React 18. To migrate to React 18, we would
first need to switch packages from Enzyme to React testing library.

- **Performance Issues:** We were limited by a threading model which forced us to retrieve all data sequentially and
  struggled with Core Web Vitals (CWV) like page load and interactivity scores. This translated into a high time to
  first byte (TTFB), which slowed down page loads and created lagging user interactions.

## Valkyrie architecture: a distributed frontend solution

To address these issues, we defined a vertically distributed frontend architecture, internally named Valkyrie. This
approach enabled us to split our frontend into distinct applications, each managed autonomously by dedicated teams.
Here's a look at how we made this transition and the core components of Valkyrie.

### Vertical distributed frontend architecture

In Valkyrie, we adopted a vertical split frontend model. This meant breaking down the monolithic application into
independently managed applications, each responsible for a specific part of the user experience. For example,
different teams now manage sections like the event discovery interface, the ticketing flow, and the creator dashboard
as separate applications. This independence allows teams to work on their areas without creating bottlenecks or
cross-team dependencies.

![Horizontal split: multiple microfrontends sharing the header and footer inside the same app. Vertical split: each application is a standalone Next.js app with its own header and footer as npm packages](/images/eventbrite-horizontal-vs-vertical-split.png)

### Architecture overview

Key elements of the Valkyrie architecture include:

- **Routing traffic to each application:** With the monolith divided, our routing system directs users to the
  appropriate application seamlessly. We achieve this by using CloudFront behaviors and setting up different base
  paths for each application. Each app resides in a separate AWS account owned by different teams, which enhances
  security and autonomy. This routing ensures that each application remains independent while still providing a
  cohesive user experience.
- **Authentication:** To manage authentication across our distributed applications, we leverage API Gateway
  authorizers. Calling a centralized Authorizer streamlines the authentication process, allowing each application to
  securely verify user identity while still operating independently.

Having each team implement its own authentication mechanism would not scale and maintaining separate systems would
increase complexity and security risks. Centralizing authentication helps us ensure a consistent, secure, and
efficient process across all applications.

- **Next.js for rendering:** We chose Next.js as our framework for building React applications due to its popularity
  and strong backing from the developer community. This framework is known for its excellent developer experience
  (DX) and ease of use, supporting a variety of features, including server-side rendering (SSR), static-site
  generation (SSG), and client-side routing out of the box with automatic performance optimizations (code-splitting,
  prefetching, preloading, streaming…). Notably, the Next.js team includes former engineers from Meta's React team,
  ensuring that all the latest features of React are integrated into the framework. The release of Next.js version 13
  introduced significant enhancements, including support for React Server Components, which can greatly reduce the
  amount of JavaScript sent to the client. This capability not only improves performance but also aligns with our goal
  of delivering a fast and efficient user experience across our applications.

Additionally, Next.js allows us to create backend-for-frontend (BFF) API routes without a UI, enabling us to build
tailored APIs that serve the specific needs of our applications. By leveraging Next.js, we can take advantage of its
robust features and strong community support to build scalable and maintainable applications.

- **Infrastructure as code with AWS CDK:** We utilized the AWS Cloud Development Kit (CDK) to build and manage our
  infrastructure as code (IaC). This approach allows us to automate the creation of environments, implement branch
  testing, and quickly spin up resources for any application within our distributed system. By defining our
  infrastructure in code, we can version control our configurations, making it easier to track changes and
  collaborate across teams. Another benefit from using CDK in TypeScript is that you can unit test it using the same
  tools developers use for their application.

Our Next.js infrastructure uses Open Next for the Lambda implementation, which optimizes serverless deployments. For
the containerized solution we leverage the Next.js output standalone build, we build docker images and we deploy them
using AWS Fargate, ensuring efficient container management. In addition to these benefits, the AWS CDK enables us to
share our infrastructure seamlessly. This means that teams focus on developing their applications independently of
the underlying infrastructure complexities. With the ability to create reusable components and modules, teams can
easily replicate environments and ensure consistency across different stages of development. Overall, using the AWS
CDK enhances our agility and efficiency, allowing us to respond quickly to changing requirements while maintaining a
robust and scalable infrastructure.

The overall architecture looks like this:

![Valkyrie architecture: CloudFront routes each base path to the API Gateway of the owning team's AWS account, a centralized Identity team authorizer handles authentication, and apps run on Lambda or Fargate](/images/eventbrite-valkyrie-architecture.png)

## Outcomes and benefits of the Valkyrie architecture

Since implementing Valkyrie, we've seen major improvements across our frontend development process, developer
experience, and site performance:

- **Team autonomy:** Each team now has full control over their application's rendering and API layers. This autonomy
  has freed teams from dependency constraints, giving them the flexibility to innovate, iterate, and deploy
  independently.
- **Enhanced developer experience:** Using Next.js as our core framework has streamlined our developer environment.
  The Next.js dev server is fast and user-friendly, enabling teams to work quickly without deep dependency on the
  legacy stack.
- **Increased efficiency and continuous deployment:** The new architecture has allowed us to go from a daily release
  schedule, imposed by our monolith, to a continuous delivery approach where deploys only take minutes. Branch
  testing is also much simpler with IaC, enabling faster validation and a more reliable CI/CD pipeline.
- **Scale and adoption:** With Valkyrie, we've scaled to more than 20 applications managed outside the monolith, with
  over 100 developers involved. This distributed approach supports rapid development cycles and allows each team to
  independently maintain their applications.
- **Performance improvements:** In some of the applications migrated to this new pattern, Core Web Vitals improved by
  15%, thanks to the independent structure of the applications, enabling better performance optimization and
  parallelization. This boost means faster load times and a smoother experience for our users.

## Conclusion

The shift to Valkyrie is transforming how we build and maintain our frontend at Eventbrite. Our teams now operate
with greater autonomy, improved developer velocity, and increased deployment frequency. By moving to a distributed,
vertically-split frontend architecture, we've not only enhanced our internal workflows but also improved performance
for our users.

As we continue to optimize Valkyrie, our goal is to further refine the developer experience, scale our
infrastructure, and provide the best possible user experience. For organizations facing similar challenges, we hope
our journey with Valkyrie serves as an inspiring roadmap toward a more efficient, scalable frontend.
