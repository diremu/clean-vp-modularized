# Clean Video Player

A lightweight, plug-and-play video player with analytics, retention tracking, and mobile-friendly controls.

## Quick Start

### 1. Include Required Files

Add these files to your project:

```plaintext
- clean-video-player.js
- clean-video-player.css
```

### 2. Link the Files in Your HTML

```html
<head>    <script
      defer
      data-domain="example"
      src="https://plausible.io/js/script.pageview-props.tagged-events.js"
    ></script>

    <link rel="stylesheet" href="path/to/clean-video-player.css">
</head>
<body>
    <!-- Your content -->
    <script src="path/to/clean-video-player.js"></script>
</body>
```

### 3. Add Video Players to Your Page

```html
<!-- Basic Video Player -->
<div class="clean-video-player" 
     data-src="path/to/your/video.mp4">
</div>

<!-- Video Player with Options -->
<div class="clean-video-player"
     data-src="path/to/your/video.mp4"
     data-autoplay="true"
     data-loop="true"
     data-analytics="on"
     data-retention-chart="on">
</div>
```

## Configuration Options

### Data Attributes

| Attribute | Type | Default | Description |
|-----------|------|---------|-------------|
| `data-src` | string | required | URL of the video file |
| `data-autoplay` | boolean | false | Enable autoplay (requires muted video) |
| `data-loop` | boolean | false | Loop video playback |
| `data-analytics` | string | "off" | Enable analytics tracking ("on"/"off") |
| `data-retention-chart` | string | "off" | Show retention charts ("on"/"off") |
| `data-id` | string | auto | Unique identifier for the player |

### Styling Options

| Attribute | Type | Default | Description |
|-----------|------|---------|-------------|
| `data-accent` | string | "#d11f18" | Accent color (hex code) |
| `data-foreground` | string | "#e9eef3" | Text color (hex code) |

## Advanced Usage

### Multiple Players on One Page

You can have multiple players with different configurations:

```html
<!-- Video Player 1 -->
<div class="clean-video-player"
     data-src="video1.mp4"
     data-accent="#ff0000">
</div>

<!-- Video Player 2 -->
<div class="clean-video-player"
     data-src="video2.mp4"
     data-accent="#00ff00"
     data-autoplay="true">
</div>

<!-- Video Player 3 -->
<div class="clean-video-player"
     data-src="video3.mp4"
     data-loop="true"
     data-analytics="on">
</div>
```

Each player instance is independent and maintains its own:

- Playback state
- Analytics data
- Retention tracking
- Volume settings
- UI customizations


### Custom Styling

Override CSS variables for custom themes:

```css
.clean-video-player {
    --vp-accent: #ff0000;
    --vp-accent-rgb: 255, 0, 0;
    --vp-accent-alpha: rgba(255, 0, 0, 0.85);
    --vp-accent-strong: rgba(255, 0, 0, 1);
    --vp-bg: #000000;
    --vp-fg: #ffffff;
    --vp-muted: #999999;
}
```

## Features

✨ **Core Features**

- 🎮 Custom controls with hover preview
- 📊 Analytics tracking
- 📈 Audience retention charts
- 🖥️ Fullscreen support
- 📱 Mobile-optimized interface
- ⚡ Lightweight and fast


🎯 **Advanced Features**

- Multiple players per page
- Independent state management
- Custom themes per instance
- Autoplay handling
- Buffer management
- Resume functionality


## Example Implementation

Create a new HTML file with this structure:

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Video Gallery</title>
    <link rel="stylesheet" href="clean-video-player.css">
    <style>
        body {
            margin: 0;
            padding: 20px;
            background: #f5f5f5;
        }
        .container {
            max-width: 1200px;
            margin: 0 auto;
            display: grid;
            gap: 20px;
        }
    </style>
</head>
<body>
    <div class="container">
        <!-- Featured Video -->
        <div class="clean-video-player"
             data-src="featured-video.mp4"
             data-analytics="on"
             data-retention-chart="on">
        </div>

        <!-- Video Gallery -->
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 20px;">
            <div class="clean-video-player" data-src="video1.mp4"></div>
            <div class="clean-video-player" data-src="video2.mp4"></div>
            <div class="clean-video-player" data-src="video3.mp4"></div>
        </div>
    </div>

    <script src="clean-video-player.js"></script>
</body>
</html>
```

## Browser Support

- Chrome 60+
- Firefox 55+
- Safari 12+
- Edge 79+
- iOS Safari 12+
- Chrome for Android 60+

## Performance Considerations

- Players are initialized only when added to the DOM
- Resources are managed independently per instance
- Event listeners are properly scoped to each player
- Automatic cleanup when players are removed

## Troubleshooting

### Common Issues

**Players not initializing:**

- Verify CSS and JS files are properly linked
- Check for JavaScript console errors
- Ensure valid video sources


**Multiple players conflict:**

- Ensure unique data-id attributes
- Check for duplicate control IDs
- Verify proper CSS scoping


## License

This player is free for personal and commercial use. Attribution appreciated but not required.
